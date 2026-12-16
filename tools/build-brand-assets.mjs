#!/usr/bin/env node
/**
 * build-brand-assets.mjs — every raster brand asset, cut from ONE master.
 *
 * The deployed mark is an image. An image cannot be recoloured by the theme or
 * scaled from a path the way the vector directions in
 * src/components/brand/marks.tsx can, so its sizes are RENDERED, not authored:
 * this script is the only place they come from and the master is its only
 * input. Re-run it whenever the master changes.
 *
 *   node tools/build-brand-assets.mjs assets/brand/gnostiri-logo-master.png
 *
 * What it writes
 *   public/logo/gnostiri-mark-small.webp    tight crop on the tile   16–48px
 *   public/logo/gnostiri-mark.webp          full crop on the tile    > 48px
 *   public/icon-32.png                      browser tab
 *   public/icon-192.png, icon-512.png       installed app, rounded tile
 *   public/icon-maskable-512.png            installed app, full bleed
 *   public/apple-touch-icon.png             iOS, full bleed
 *   src/lib/win-card-mark.ts                the win card's copy, as a data URI
 *
 * sharp is already a dependency (the win card rasterises through it), so this
 * adds nothing to the tree.
 */

import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const masterArg = process.argv[2];
if (!masterArg) {
  console.error("usage: node tools/build-brand-assets.mjs <master.png>");
  process.exit(1);
}
const MASTER = resolve(masterArg);

/**
 * Geometry, measured on the 1672×941 master: the hole's core sits at (848, 453)
 * and the bright ring's median radius is 191px. FULL keeps the ring and its
 * halo; TIGHT keeps the ring alone, so it reads bolder at the 16–48px the app
 * renders. Re-measure both for a different master.
 */
const CENTER = { x: 848, y: 453 };
const FULL = 270;
const TIGHT = 230;
/** Where each crop starts fading out, as a fraction of its own radius. */
const FULL_FADE = 0.85;
const TIGHT_FADE = 0.86;
/** The icon tile, in the colour the retired public/icon.svg drew under its mark. */
const TILE = "#0A0F1E";
const TILE_RADIUS = 11 / 48;
/** How much of the tile the art fills. */
const FULL_ON_TILE = 0.82;
const TIGHT_ON_TILE = 0.92;
const TIGHT_ON_FAVICON = 0.94;
/** Maskable and iOS mask the canvas themselves, so the art stays in the safe zone. */
const FULL_BLEED = 0.8;

/**
 * A square crop around the hole with a circular soft edge: the glow fades to
 * nothing at the crop's radius, so it never ends in a straight line on a tile.
 */
async function disc(half, fadeFrom) {
  const size = half * 2;
  const { data } = await sharp(MASTER)
    .extract({ left: CENTER.x - half, top: CENTER.y - half, width: size, height: size })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const d = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half;
      if (d <= fadeFrom) continue;
      const t = Math.min(1, (d - fadeFrom) / (1 - fadeFrom));
      const alpha = (y * size + x) * 4 + 3;
      data[alpha] = Math.round(data[alpha] * (1 - t * t * (3 - 2 * t)));
    }
  }
  return sharp(data, { raw: { width: size, height: size, channels: 4 } });
}

/** The crop seated on the tile — rounded, or full bleed when radius is 0. */
async function onTile(art, size, scale, radius) {
  const artSize = Math.round(size * scale);
  const artPng = await art.clone().resize(artSize, artSize, { kernel: "lanczos3" }).png().toBuffer();
  const offset = Math.round((size - artSize) / 2);
  const base = radius
    ? sharp(
        Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${Math.round(size * radius)}" fill="${TILE}"/></svg>`,
        ),
      )
    : sharp({ create: { width: size, height: size, channels: 4, background: TILE } });
  return base.composite([{ input: artPng, left: offset, top: offset }]);
}

const full = await disc(FULL, FULL_FADE);
const tight = await disc(TIGHT, TIGHT_FADE);

mkdirSync(join(ROOT, "public/logo"), { recursive: true });

const webp = { quality: 90, alphaQuality: 100, effort: 6 };
const png = { compressionLevel: 9 };
/** 256 dithered colours: indistinguishable at icon size, a quarter of the bytes. */
const icon = { palette: true, quality: 95, effort: 10 };
const written = [];
async function write(name, pipeline) {
  const target = join(ROOT, name);
  const info = await pipeline.toFile(target);
  written.push(`${name.padEnd(38)} ${String(info.size).padStart(7)} bytes  ${info.width}×${info.height}`);
}

await write("public/logo/gnostiri-mark-small.webp", (await onTile(tight, 128, TIGHT_ON_TILE, TILE_RADIUS)).webp(webp));
await write("public/logo/gnostiri-mark.webp", (await onTile(full, 256, FULL_ON_TILE, TILE_RADIUS)).webp(webp));
await write("public/icon-32.png", (await onTile(tight, 32, TIGHT_ON_FAVICON, TILE_RADIUS)).png(png));
await write("public/icon-192.png", (await onTile(full, 192, FULL_ON_TILE, TILE_RADIUS)).png(icon));
await write("public/icon-512.png", (await onTile(full, 512, FULL_ON_TILE, TILE_RADIUS)).png(icon));
await write("public/icon-maskable-512.png", (await onTile(full, 512, FULL_BLEED, 0)).png(icon));
await write("public/apple-touch-icon.png", (await onTile(full, 180, FULL_BLEED, 0)).png(icon));

/**
 * The win card: librsvg inside a serverless function cannot read public/, so
 * its copy travels as a data URI, encoded like the icons.
 */
const cardPng = await full.clone().resize(300, 300, { kernel: "lanczos3" }).png(icon).toBuffer();
writeFileSync(
  join(ROOT, "src/lib/win-card-mark.ts"),
  `/**
 * GENERATED by tools/build-brand-assets.mjs — do not edit by hand.
 *
 * The deployed mark as the win card needs it: a PNG data URI, because the card
 * is rasterised by librsvg inside a serverless function that cannot read
 * public/. Cut from the same master as every other size.
 */
export const WIN_CARD_MARK = "data:image/png;base64,${cardPng.toString("base64")}";
`,
);
written.push(`${"src/lib/win-card-mark.ts".padEnd(38)} ${String(cardPng.length).padStart(7)} bytes  300×300 (PNG, base64)`);

console.log(written.join("\n"));
