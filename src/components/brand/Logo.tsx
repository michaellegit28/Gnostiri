/**
 * Logo — the Gnostiri identity, and the one place app code imports it from.
 *
 * The MARK itself now lives in ./marks (three authored directions, one deployed
 * by a single constant). LogoMark stays the export every caller already
 * imports, so moving the identity is a one-line change in marks.tsx and nothing
 * else in the app has to know.
 *
 * The brand constants below are the ONE documented exception to the zero-hex
 * bar: globals.css is the APP palette, but a brand artifact is painted as flat
 * colour rather than app chrome — the WhatsApp win card rasterises to PNG, an
 * outbound email cannot read custom properties, a PWA manifest is metadata, a
 * provider's mark is trademark-locked. Every value an artifact needs lives in
 * ./brand-constants and is re-exported from HERE: one source, one meaning, no
 * colour scattered across libs and routes.
 */

export {
  BRAND_BG_DEEP,
  BRAND_CREAM,
  BRAND_GOLD,
  BRAND_GOLD_DEEP,
  BRAND_GOLD_LIGHT,
  BRAND_LINE,
  BRAND_NAVY,
  BRAND_TEXT,
  BRAND_TEXT_DIM,
  BRAND_TEXT_MUTED,
  BRAND_TEXT_SOFT,
  BRAND_TEXT_SUBTLE,
  GOOGLE_G_BLUE,
  GOOGLE_G_GREEN,
  GOOGLE_G_RED,
  GOOGLE_G_YELLOW,
} from "./brand-constants";

export { MARKS, ACTIVE_MARK, MARK_INK, type MarkId } from "./marks";
export { ActiveMark as LogoMark } from "./marks";

import { ActiveMark as LogoMark } from "./marks";

export default function Logo({
  size = 32,
  withWordmark = false,
  className,
}: {
  size?: number;
  withWordmark?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <LogoMark size={size} />
      {withWordmark && (
        <span className="font-serif text-lg font-bold tracking-tight text-ink">Gnostiri</span>
      )}
    </span>
  );
}
