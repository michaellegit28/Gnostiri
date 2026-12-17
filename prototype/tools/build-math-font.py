#!/usr/bin/env python3
"""Builds src/assets/gnostiri-math.woff2.

Inter, Inter Tight and JetBrains Mono do not contain the mathematical
operators the fixtures use (→ √ ∝ ≈ ≠ ≡ ≤ ≥ ⌈ ⌉). Without a glyph of their
own these characters fall through to whatever the operating system happens to
have, which is a different face on every device, and a blank or a box where
there is none. This script draws those ten glyphs as a tiny companion font so
the product renders them identically everywhere.

The outlines are generated here, not copied from another font. They are
monoline strokes at the weight of Inter Regular and JetBrains Mono Regular
(78 units per 1000), centred on Inter's maths axis (285), with Inter's
vertical metrics so that the font never changes a line's height.

    python3 -m venv .venv
    .venv/bin/pip install fonttools brotli skia-pathops
    .venv/bin/python tools/build-math-font.py

Run from the prototype's root. Requires Python 3.9 or later. The font is
committed; this script exists so that it can be regenerated and reviewed.
"""
from __future__ import annotations

import math
import os
import sys

import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

UPM = 1000
STROKE = 78
H = STROKE / 2
AXIS = 285  # Inter's maths axis: the centre of its minus and equal signs
ADV = 662  # Inter's advance for "=", so the operators line up with it
SIDE = 110  # the left and right edge of Inter's "="

FAMILY = "Meridian Math"
STYLE = "Regular"
PS_NAME = "MeridianMath-Regular"
VERSION = "1.000"


# ── geometry ────────────────────────────────────────────────────────────────


def rect(x0: float, y0: float, x1: float, y1: float) -> list[tuple[float, float]]:
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def bar(y: float, x0: float = SIDE, x1: float = ADV - SIDE) -> list[tuple[float, float]]:
    """A horizontal stroke centred on y."""
    return rect(x0, y - H, x1, y + H)


def chevron(
    xa: float,
    xr: float,
    yc: float,
    slope: float = 0.505,
    thick: float = 92,
    flat: float = 62,
) -> list[tuple[float, float]]:
    """A "<" or ">" whose apex is at xa and whose arms end at xr.

    slope is rise over run, thick the arm's vertical thickness and flat the
    height of the truncated apex: the three proportions of Inter's own "<".
    """
    d = 1 if xr > xa else -1
    rise = abs(xr - xa) * slope
    inner = (thick - flat / 2) / slope
    return [
        (xa, yc + flat / 2),
        (xr, yc + flat / 2 + rise),
        (xr, yc + flat / 2 + rise - thick),
        (xa + d * inner, yc),
        (xr, yc - flat / 2 - rise + thick),
        (xr, yc - flat / 2 - rise),
        (xa, yc - flat / 2),
    ]


def stroke(points: list[tuple[float, float]], h: float = H, miter_limit: float = 2.5) -> list[tuple[float, float]]:
    """Offsets an open polyline to a closed outline with butt caps.

    Joins are mitred, or bevelled where the miter would be longer than
    miter_limit times the half-width.
    """
    n = len(points) - 1
    dirs = []
    normals = []
    for i in range(n):
        dx = points[i + 1][0] - points[i][0]
        dy = points[i + 1][1] - points[i][1]
        length = math.hypot(dx, dy)
        dirs.append((dx / length, dy / length))
        normals.append((-dy / length, dx / length))

    def side(sign: float) -> list[tuple[float, float]]:
        out = [(points[0][0] + sign * normals[0][0] * h, points[0][1] + sign * normals[0][1] * h)]
        for j in range(1, n):
            px, py = points[j]
            a = (px + sign * normals[j - 1][0] * h, py + sign * normals[j - 1][1] * h)
            b = (px + sign * normals[j][0] * h, py + sign * normals[j][1] * h)
            d0, d1 = dirs[j - 1], dirs[j]
            cross = d0[0] * d1[1] - d0[1] * d1[0]
            turn = math.acos(max(-1.0, min(1.0, d0[0] * d1[0] + d0[1] * d1[1])))
            ratio = 1.0 / math.cos(turn / 2) if turn < math.pi else math.inf
            if abs(cross) < 1e-9 or ratio > miter_limit:
                out += [a, b]  # collinear, or too sharp: a bevel
                continue
            # Intersection of the two offset lines.
            wx, wy = b[0] - a[0], b[1] - a[1]
            s = (wx * d1[1] - wy * d1[0]) / cross
            out.append((a[0] + d0[0] * s, a[1] + d0[1] * s))
        out.append((points[n][0] + sign * normals[n - 1][0] * h, points[n][1] + sign * normals[n - 1][1] * h))
        return out

    return side(1) + list(reversed(side(-1)))


def arc(cx: float, cy: float, rx: float, ry: float, a0: float, a1: float, steps: int = 96) -> list[tuple[float, float]]:
    """Points on an ellipse from a0 to a1 degrees, counter-clockwise."""
    return [
        (cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / steps)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / steps)))
        for i in range(steps + 1)
    ]


def tilde(y0: float, x0: float = SIDE, length: float = ADV - 2 * SIDE, amp: float = 40, steps: int = 64) -> list[tuple[float, float]]:
    """One full sine period: the stroke of ≈."""
    return [
        (x0 + length * i / steps, y0 + amp * math.sin(2 * math.pi * i / steps))
        for i in range(steps + 1)
    ]


def bezier(p0: tuple[float, float], c: tuple[float, float], p1: tuple[float, float], steps: int = 32) -> list[tuple[float, float]]:
    """Points on a quadratic Bezier from p0 to p1 with control point c."""
    out = []
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        out.append((u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]))
    return out


def signed_area(contour: list[tuple[float, float]]) -> float:
    return sum(
        contour[i][0] * contour[(i + 1) % len(contour)][1] - contour[(i + 1) % len(contour)][0] * contour[i][1]
        for i in range(len(contour))
    )


def inside(point: tuple[float, float], contour: list[tuple[float, float]]) -> bool:
    """Whether a point is inside a polygon (ray casting)."""
    x, y = point
    hit = False
    for i in range(len(contour)):
        x0, y0 = contour[i]
        x1, y1 = contour[(i + 1) % len(contour)]
        if (y0 > y) != (y1 > y) and x < x0 + (y - y0) * (x1 - x0) / (y1 - y0):
            hit = not hit
    return hit


def union(*contours: list[tuple[float, float]]) -> list[list[tuple[float, float]]]:
    """Merges overlapping contours into clean outlines.

    TrueType fills by winding number, so a counter (a hole, such as the bowl
    of ∝) must run opposite to the outline that contains it: outer contours
    are returned clockwise, holes counter-clockwise.
    """
    path = pathops.Path()
    for contour in contours:
        path.moveTo(*contour[0])
        for point in contour[1:]:
            path.lineTo(*point)
        path.close()
    recorder = RecordingPen()
    pathops.union([path], recorder)
    out: list[list[tuple[float, float]]] = []
    current: list[tuple[float, float]] = []
    for op, args in recorder.value:
        if op == "moveTo":
            current = [args[0]]
        elif op == "lineTo":
            current.append(args[0])
        elif op in ("curveTo", "qCurveTo"):
            # Flatten: every glyph here is drawn from polylines.
            current.append(args[-1])
        elif op == "closePath":
            out.append(current)
            current = []
    for i, contour in enumerate(out):
        depth = sum(1 for j, other in enumerate(out) if j != i and inside(contour[0], other))
        if (signed_area(contour) < 0) != (depth % 2 == 0):
            contour.reverse()
    return out


# ── the ten glyphs ──────────────────────────────────────────────────────────
# Each entry: code point, advance width, contours.

CEIL_TOP = 680
CEIL_ADV = 440


def glyphs() -> list[tuple[int, int, list[list[tuple[float, float]]]]]:
    out = []

    # →  a shaft with a head; the tip is truncated like Inter's ">"
    out.append((
        0x2192,
        ADV,
        union(bar(AXIS, 50, 560), chevron(610, 430, AXIS, slope=0.6)),
    ))

    # √  the radical, with a short vinculum that ends at the advance
    out.append((
        0x221A,
        700,
        union(stroke([(50, 320), (160, 320), (270, 30), (480, 650), (700, 650)])),
    ))

    # ∝  a bowl and the two tangents that meet on its axis: the arms cross and
    #     end beyond the crossing, the shape readers know from alpha. The
    #     tangent point at 50 degrees sets the arms at 40 degrees to the axis.
    cx, radius, theta = 250, 180, math.radians(50)
    cross = cx + radius / math.cos(theta)
    arm = (math.sin(theta), -math.cos(theta))
    tail = 180
    lower_tip = (cross + tail * arm[0], AXIS + tail * arm[1])
    upper_tip = (cross + tail * arm[0], AXIS - tail * arm[1])
    out.append((
        0x221D,
        730,
        union(stroke([lower_tip] + arc(cx, AXIS, radius, radius, 50, 310) + [upper_tip])),
    ))

    # ≈  two tildes, spaced like the bars of "="
    out.append((
        0x2248,
        ADV,
        union(stroke(tilde(AXIS + 106)), stroke(tilde(AXIS - 106))),
    ))

    # ≠  "=" with a slash
    slash_half = H / math.sin(math.radians(70))
    out.append((
        0x2260,
        ADV,
        union(
            bar(AXIS + 106),
            bar(AXIS - 106),
            [(430 - slash_half, 560), (430 + slash_half, 560), (232 + slash_half, 10), (232 - slash_half, 10)],
        ),
    ))

    # ≡
    out.append((
        0x2261,
        ADV,
        union(bar(AXIS + 212), bar(AXIS), bar(AXIS - 212)),
    ))

    # ≤  a chevron over a bar; the bar sits where the lower arm would end
    x0, x1 = 151, 511
    yc = 366
    out.append((
        0x2264,
        ADV,
        union(bar(60.5, x0, x1), chevron(x0, x1, yc)),
    ))

    # ≥
    out.append((
        0x2265,
        ADV,
        union(bar(60.5, x0, x1), chevron(x1, x0, yc)),
    ))

    # ⌈ ⌉  ceiling brackets, from the baseline to just under cap height
    out.append((
        0x2308,
        CEIL_ADV,
        union([(81, 0), (159, 0), (159, CEIL_TOP - STROKE), (400, CEIL_TOP - STROKE), (400, CEIL_TOP), (81, CEIL_TOP)]),
    ))
    out.append((
        0x2309,
        CEIL_ADV,
        union([(359, 0), (281, 0), (281, CEIL_TOP - STROKE), (40, CEIL_TOP - STROKE), (40, CEIL_TOP), (359, CEIL_TOP)]),
    ))
    return out


# ── font assembly ───────────────────────────────────────────────────────────


def build(path: str) -> None:
    entries = glyphs()
    order = [".notdef"] + [f"uni{cp:04X}" for cp, _, _ in entries]
    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({cp: f"uni{cp:04X}" for cp, _, _ in entries})

    glyf = {}
    metrics = {}
    for cp, adv, contours in entries:
        pen = TTGlyphPen(None)
        for contour in contours:
            pen.moveTo((round(contour[0][0]), round(contour[0][1])))
            for point in contour[1:]:
                pen.lineTo((round(point[0]), round(point[1])))
            pen.closePath()
        glyf[f"uni{cp:04X}"] = pen.glyph()
        xs = [p[0] for c in contours for p in c]
        metrics[f"uni{cp:04X}"] = (adv, round(min(xs)))

    empty = TTGlyphPen(None)
    empty.moveTo((0, 0))
    empty.lineTo((0, 0))
    empty.closePath()
    glyf[".notdef"] = empty.glyph()
    metrics[".notdef"] = (600, 0)

    fb.setupGlyf(glyf)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=969, descent=-241, lineGap=0)
    fb.setupNameTable({
        "familyName": FAMILY,
        "styleName": STYLE,
        "uniqueFontIdentifier": f"{VERSION};GNST;{PS_NAME}",
        "fullName": f"{FAMILY} {STYLE}",
        "psName": PS_NAME,
        "version": f"Version {VERSION}",
        "copyright": "Copyright (c) 2026 Gnostiri. Generated by tools/build-math-font.py.",
        "manufacturer": "Gnostiri",
        "designer": "Gnostiri design system (Meridian)",
        "description": "Ten mathematical operators drawn for the Meridian design system, to accompany Inter and JetBrains Mono.",
        "licenseDescription": "For use within Gnostiri products.",
    })
    fb.setupOS2(
        version=4,  # bits 7 to 9 of fsSelection need version 4 or later
        sTypoAscender=969,
        sTypoDescender=-241,
        sTypoLineGap=0,
        usWinAscent=969,
        usWinDescent=241,
        sxHeight=546,
        sCapHeight=727,
        fsSelection=0b11000000,  # REGULAR | USE_TYPO_METRICS, as Inter sets them
    )
    fb.setupPost(keepGlyphNames=False)
    fb.font["head"].fontRevision = float(VERSION)
    fb.save(path)
    print(f"wrote {path}: {len(entries)} glyphs, {os.path.getsize(path)} bytes")


def main() -> int:
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(root, "src", "assets", "meridian-math.woff2")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    build(out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
