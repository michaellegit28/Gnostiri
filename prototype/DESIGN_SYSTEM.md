# Meridian — the Gnostiri design system

Meridian is the design system behind the Gnostiri prototype: one dark theme, one light theme, one accent contract per destination, and a small set of primitives that every screen is built from. This file is the written reference. The running reference is the **Design system** page inside the prototype (`#/system`), which shows every token and component in the current theme.

| Layer | File |
| --- | --- |
| Tokens | [`src/styles/tokens.css`](src/styles/tokens.css) |
| Tailwind mapping | [`tailwind.config.ts`](tailwind.config.ts) |
| Shared surfaces and motion rules | [`src/styles/base.css`](src/styles/base.css) |
| Mathematical operators | [`src/assets/meridian-math.woff2`](src/assets/meridian-math.woff2), drawn by [`tools/build-math-font.py`](tools/build-math-font.py) |
| Contrast audit | [`tools/contrast.mjs`](tools/contrast.mjs) |

## Principles

1. **A theme is an attribute, never a second set of components.** `data-theme="dark"` ("Night Scholar", the default) and `data-theme="light"` ("Paper") swap token values under the same markup.
2. **The accent is the place.** The shell sets `data-dest` on the app frame; every accent token resolves from it, so a component never knows which destination it is in.
3. **Gold is the spark.** It is reserved for the Tutor and for moments of insight. It is never a general accent, and it never fills a large area.
4. **One card, one focus ring, one live region.** A plate is the only card. The focus ring is the theme's ink colour everywhere. Every announcement goes through a single polite live region.
5. **Layout follows the frame, not the window.** Responsive variants are container queries on the app frame, which is what lets the review bar show the same running app at phone, tablet and desktop widths.
6. **Motion carries meaning or it is not there.** Transitions are short, and both the operating-system setting and the in-app switch stop them.
7. **Every state is designed.** Loading, empty, error, disabled, pressed, focus, selected and streaming all have a defined appearance.

## Colour

### Layers

1. **Primitives** — surfaces, text and hairlines, stored as RGB channel triples so Tailwind opacity modifiers (`bg-surface/60`, `border-line/40`) work.
2. **Semantic** — the destination accent, gold, status and subject colours.
3. **Component** — radius, elevation, motion and layout measures.

Token names match production's `src/app/globals.css` wherever the meaning is the same (`--bg`, `--surface`, `--border`, `--text-muted`, `--gold-text`), so this file can be diffed against the app rather than translated.

### Primitives and semantic colours

| Token | Tailwind | Night Scholar | Paper | Used for |
| --- | --- | --- | --- | --- |
| `--bg-deep` | `bg-deep` | `#081022` | `#E9EDFA` | Deepest ground: splash screens, scrims |
| `--bg` | `bg` | `#101B33` | `#F7F9FF` | Page ground |
| `--surface` | `surface` | `#172642` | `#FFFFFF` | Plates, the rail, sheets |
| `--surface-2` | `surface-2` | `#263956` | `#E9EDFA` | Raised: inputs, inset wells, hover rows |
| `--border` | `line` | `#2C3D5C` | `#D6DEEE` | Hairlines |
| `--border-strong` | `line-strong` | `#5570A8` | `#7C90B4` | Control borders, selected edges (3:1 or better) |
| `--input-border` | `line-input` | `#7A94CC` | `#64748B` | Form-control borders (4.5:1 or better) |
| `--text` | `ink` | `#FFFFFF` | `#17264A` | Primary text |
| `--text-muted` | `muted` | `#AAB8D3` | `#53617B` | Secondary text |
| `--text-subtle` | `subtle` | `#97A6C4` | `#5A6B8C` | Lowest text step, eyebrows |
| `--text-placeholder` | `placeholder` | `#97A6C4` | `#5A6B8C` | Placeholders |
| `--text-disabled` | `disabled` | `#71809F` | `#8A94AC` | Disabled decoration only |
| `--link` | `link` | `#8FB8FF` | `#2547D6` | Links |
| `--focus` | `focus` | `#FFFFFF` | `#17264A` | The focus ring |
| `--gold` | `gold` | `#FFD17A` | `#B8860B` | Gold for icons, rules and large display |
| `--gold-text` | `gold-text` | `#FFD17A` | `#7A4A00` | Gold as body text |
| `--gold-fill` | `gold-fill` | `#F5A623` | `#F5A623` | Solar Gold: the brand mark and flat fills, in both themes |
| `--gold-deep` | `gold-deep` | `#9C7A1E` | `#9C7A1E` | Gradient shade |
| `--on-gold` | `gold-on` | `#081022` | `#081022` | Ink on any gold fill |
| `--success` | `success` | `#36C9A5` | `#23866A` | Success fills, borders, charts |
| `--success-text` | `success-text` | `#86EFAC` | `#146C43` | Success as text |
| `--warning` | `warning` | `#F5A623` | `#A16207` | Warning fills, borders, charts |
| `--warning-text` | `warning-text` | `#FFD17A` | `#924008` | Warning as text |
| `--danger` | `danger` | `#FF6B5E` | `#A83232` | Danger fills, borders, charts |
| `--danger-text` | `danger-text` | `#FF8A80` | `#A83232` | Danger as text |
| `--info` | `info` | `#82A0FF` | `#2547D6` | Information fills, borders, charts |
| `--info-text` | `info-text` | `#8FB8FF` | `#2547D6` | Information as text |
| `--hs-accent` | `dest-hs` | `#42D6DC` | `#0E7490` | High School identity in the switcher |
| `--uni-accent` | `dest-uni` | `#668BFF` | `#315CFF` | University identity in the switcher |
| `--disc-accent` | `dest-disc` | `#B59AFF` | `#6B3FD0` | Discovery identity in the switcher |
| `--subj-physics` | `subj-physics` | `#7DD3FC` | `#0369A1` | Physics |
| `--subj-chem` | `subj-chem` | `#54E0BE` | `#065F46` | Chemistry |
| `--subj-bio` | `subj-bio` | `#F78FC9` | `#A81E5B` | Biology |
| `--subj-math` | `subj-math` | `#B9A3FF` | `#5B21B6` | Mathematics |
| `--subj-cs` | `subj-cs` | `#42D6DC` | `#067682` | Computer science |
| `--subj-econ` | `subj-econ` | `#FFD17A` | `#924008` | Economics |
| `--subj-english` | `subj-english` | `#CBD5E1` | `#53617B` | English |

### The accent contract

The shell sets `data-dest="university" | "highschool" | "discovery"` on the frame. Five tokens resolve from it. A component uses `bg-accent`, `text-accent-on`, `text-accent-text` and never a destination colour directly.

| Destination | Theme | `--accent` | `--accent-hover` | `--on-accent` | `--accent-text` | `--accent-2` |
| --- | --- | --- | --- | --- | --- | --- |
| University | Night Scholar | `#668BFF` | `#82A0FF` | `#0A1530` | `#82A0FF` | `#B59AFF` |
| University | Paper | `#315CFF` | `#254BE6` | `#FFFFFF` | `#2547D6` | `#6D28D9` |
| High School | Night Scholar | `#42D6DC` | `#6EE6EB` | `#081022` | `#42D6DC` | `#54E0BE` |
| High School | Paper | `#0E7490` | `#0B6078` | `#FFFFFF` | `#067682` | `#047857` |
| Discovery | Night Scholar | `#B59AFF` | `#C9B4FF` | `#0A1530` | `#B59AFF` | `#F4A0D6` |
| Discovery | Paper | `#6B3FD0` | `#5B21B6` | `#FFFFFF` | `#6B3FD0` | `#BE185D` |

`--hs-accent`, `--uni-accent` and `--disc-accent` exist for the one place where all three destinations are visible at once: the switcher in the rail and the menu.

### Rules

- A component never names a hex value. A new colour needs a token first, and a token needs an entry in `tools/contrast.mjs`.
- Text on `bg`, `surface` and `surface-2` uses `text`, `text-muted` or `text-subtle`. Nothing smaller than `text-subtle` is used for information.
- `text-disabled` is decorative. It is only ever paired with the disabled state, which is announced by the control itself.
- Hover, active and selected are overlays (`--fill-hover`, `--fill-active`, `--fill-selected`), so there is no fourth surface to maintain.
- The brand mark is always Solar Gold `#F5A623` on `#0A0F1E`, in both themes. It, the browser's theme-colour tag and the prototype's review bar are the only places a literal colour appears; the review bar is not part of the product.

### Contrast

Every text pair clears 4.5:1 and primary text clears 7:1. Control boundaries clear 3:1, form-control borders clear 4.5:1, an accent or gold fill clears 3:1 against its ground, and ink on an accent or gold fill clears 4.5:1. The table is generated: `node tools/contrast.mjs --markdown`.

| Pair | Foreground | Background | Night Scholar | Paper | Floor |
| --- | --- | --- | --- | --- | --- |
| Primary text | `text` | `bg` | 17.12:1 | 14.12:1 | 7:1 |
| Secondary text | `text-muted` | `bg` | 8.57:1 | 5.93:1 | 4.5:1 |
| Lowest text step | `text-subtle` | `bg` | 6.98:1 | 5.09:1 | 4.5:1 |
| Placeholder | `text-placeholder` | `bg` | 6.98:1 | 5.09:1 | 4.5:1 |
| Link | `link` | `bg` | 8.53:1 | 6.76:1 | 4.5:1 |
| Gold text | `gold-text` | `bg` | 11.95:1 | 7.11:1 | 4.5:1 |
| Success text | `success-text` | `bg` | 12.19:1 | 6.13:1 | 4.5:1 |
| Warning text | `warning-text` | `bg` | 11.95:1 | 6.74:1 | 4.5:1 |
| Danger text | `danger-text` | `bg` | 7.50:1 | 6.30:1 | 4.5:1 |
| Info text | `info-text` | `bg` | 8.53:1 | 6.76:1 | 4.5:1 |
| Subject · physics | `subj-physics` | `bg` | 10.27:1 | 5.64:1 | 4.5:1 |
| Subject · chem | `subj-chem` | `bg` | 10.42:1 | 7.30:1 | 4.5:1 |
| Subject · bio | `subj-bio` | `bg` | 7.93:1 | 6.65:1 | 4.5:1 |
| Subject · math | `subj-math` | `bg` | 7.95:1 | 8.53:1 | 4.5:1 |
| Subject · cs | `subj-cs` | `bg` | 9.69:1 | 5.09:1 | 4.5:1 |
| Subject · econ | `subj-econ` | `bg` | 11.95:1 | 6.74:1 | 4.5:1 |
| Subject · english | `subj-english` | `bg` | 11.53:1 | 5.93:1 | 4.5:1 |
| Primary text | `text` | `surface` | 15.08:1 | 14.87:1 | 7:1 |
| Secondary text | `text-muted` | `surface` | 7.55:1 | 6.24:1 | 4.5:1 |
| Lowest text step | `text-subtle` | `surface` | 6.15:1 | 5.36:1 | 4.5:1 |
| Placeholder | `text-placeholder` | `surface` | 6.15:1 | 5.36:1 | 4.5:1 |
| Link | `link` | `surface` | 7.52:1 | 7.12:1 | 4.5:1 |
| Gold text | `gold-text` | `surface` | 10.52:1 | 7.48:1 | 4.5:1 |
| Success text | `success-text` | `surface` | 10.74:1 | 6.45:1 | 4.5:1 |
| Warning text | `warning-text` | `surface` | 10.52:1 | 7.10:1 | 4.5:1 |
| Danger text | `danger-text` | `surface` | 6.61:1 | 6.63:1 | 4.5:1 |
| Info text | `info-text` | `surface` | 7.52:1 | 7.12:1 | 4.5:1 |
| Subject · physics | `subj-physics` | `surface` | 9.05:1 | 5.93:1 | 4.5:1 |
| Subject · chem | `subj-chem` | `surface` | 9.18:1 | 7.68:1 | 4.5:1 |
| Subject · bio | `subj-bio` | `surface` | 6.99:1 | 7.00:1 | 4.5:1 |
| Subject · math | `subj-math` | `surface` | 7.00:1 | 8.98:1 | 4.5:1 |
| Subject · cs | `subj-cs` | `surface` | 8.54:1 | 5.36:1 | 4.5:1 |
| Subject · econ | `subj-econ` | `surface` | 10.52:1 | 7.10:1 | 4.5:1 |
| Subject · english | `subj-english` | `surface` | 10.16:1 | 6.24:1 | 4.5:1 |
| Primary text | `text` | `surface-2` | 11.65:1 | 12.71:1 | 7:1 |
| Secondary text | `text-muted` | `surface-2` | 5.83:1 | 5.34:1 | 4.5:1 |
| Lowest text step | `text-subtle` | `surface-2` | 4.75:1 | 4.59:1 | 4.5:1 |
| Placeholder | `text-placeholder` | `surface-2` | 4.75:1 | 4.59:1 | 4.5:1 |
| Link | `link` | `surface-2` | 5.81:1 | 6.09:1 | 4.5:1 |
| Gold text | `gold-text` | `surface-2` | 8.13:1 | 6.40:1 | 4.5:1 |
| Success text | `success-text` | `surface-2` | 8.30:1 | 5.52:1 | 4.5:1 |
| Warning text | `warning-text` | `surface-2` | 8.13:1 | 6.07:1 | 4.5:1 |
| Danger text | `danger-text` | `surface-2` | 5.10:1 | 5.67:1 | 4.5:1 |
| Info text | `info-text` | `surface-2` | 5.81:1 | 6.09:1 | 4.5:1 |
| Subject · physics | `subj-physics` | `surface-2` | 6.99:1 | 5.07:1 | 4.5:1 |
| Subject · chem | `subj-chem` | `surface-2` | 7.09:1 | 6.57:1 | 4.5:1 |
| Subject · bio | `subj-bio` | `surface-2` | 5.40:1 | 5.98:1 | 4.5:1 |
| Subject · math | `subj-math` | `surface-2` | 5.41:1 | 7.68:1 | 4.5:1 |
| Subject · cs | `subj-cs` | `surface-2` | 6.59:1 | 4.58:1 | 4.5:1 |
| Subject · econ | `subj-econ` | `surface-2` | 8.13:1 | 6.07:1 | 4.5:1 |
| Subject · english | `subj-english` | `surface-2` | 7.85:1 | 5.34:1 | 4.5:1 |
| Strong border | `border-strong` | `bg` | 3.48:1 | 3.07:1 | 3:1 |
| Input border | `input-border` | `bg` | 5.65:1 | 4.52:1 | 4.5:1 |
| Focus ring | `focus` | `bg` | 17.12:1 | 14.12:1 | 3:1 |
| Gold fill | `gold` | `bg` | 11.95:1 | 3.09:1 | 3:1 |
| Success fill | `success` | `bg` | 8.20:1 | 4.25:1 | 3:1 |
| Warning fill | `warning` | `bg` | 8.45:1 | 4.68:1 | 3:1 |
| Danger fill | `danger` | `bg` | 6.13:1 | 6.30:1 | 3:1 |
| Strong border | `border-strong` | `surface` | 3.07:1 | 3.23:1 | 3:1 |
| Input border | `input-border` | `surface` | 4.98:1 | 4.76:1 | 4.5:1 |
| Focus ring | `focus` | `surface` | 15.08:1 | 14.87:1 | 3:1 |
| Gold fill | `gold` | `surface` | 10.52:1 | 3.25:1 | 3:1 |
| Success fill | `success` | `surface` | 7.22:1 | 4.48:1 | 3:1 |
| Warning fill | `warning` | `surface` | 7.44:1 | 4.92:1 | 3:1 |
| Danger fill | `danger` | `surface` | 5.40:1 | 6.63:1 | 3:1 |
| Ink on gold | `on-gold` | `gold` | 13.23:1 | 5.83:1 | 4.5:1 |
| Ink on Solar Gold | `on-gold` | `gold-fill` | 9.36:1 | 9.36:1 | 4.5:1 |
| Accent text · highschool | `--accent-text` | `bg` | 9.69:1 | 5.09:1 | 4.5:1 |
| Accent text · highschool | `--accent-text` | `surface-2` | 6.59:1 | 4.58:1 | 4.5:1 |
| Ink on accent · highschool | `--on-accent` | `--accent` | 10.73:1 | 5.36:1 | 4.5:1 |
| Accent fill · highschool | `--accent` | `surface` | 8.54:1 | 5.36:1 | 3:1 |
| Accent text · university | `--accent-text` | `bg` | 6.87:1 | 6.76:1 | 4.5:1 |
| Accent text · university | `--accent-text` | `surface-2` | 4.67:1 | 6.09:1 | 4.5:1 |
| Ink on accent · university | `--on-accent` | `--accent` | 5.76:1 | 5.12:1 | 4.5:1 |
| Accent fill · university | `--accent` | `surface` | 4.81:1 | 5.12:1 | 3:1 |
| Accent text · discovery | `--accent-text` | `bg` | 7.36:1 | 6.14:1 | 4.5:1 |
| Accent text · discovery | `--accent-text` | `surface-2` | 5.01:1 | 5.53:1 | 4.5:1 |
| Ink on accent · discovery | `--on-accent` | `--accent` | 7.77:1 | 6.47:1 | 4.5:1 |
| Accent fill · discovery | `--accent` | `surface` | 6.49:1 | 6.47:1 | 3:1 |

## Typography

| Role | Family | Why |
| --- | --- | --- |
| Display and headings | Inter Tight Variable | Tighter, more deliberate at large sizes |
| Body and interface | Inter Variable | The production app's body face, with `cv02`, `cv03`, `cv04` and `cv11` enabled |
| Eyebrows, formulas, code, numerals | JetBrains Mono Variable | Tabular figures, so timers and scores do not jitter |
| Mathematical operators | Meridian Math | The ten operators the other three do not contain: `→ √ ∝ ≈ ≠ ≡ ≤ ≥ ⌈ ⌉` |

| Step | Size | Line height | Tracking | Weight | Used for |
| --- | --- | --- | --- | --- | --- |
| `display-xl` | 2.25rem → 3rem | 1.08 | −0.03em | 600 | The one page title on a destination home |
| `display-lg` | 1.75rem → 2.25rem | 1.14 | −0.025em | 600 | Page titles |
| `display-md` | 1.375rem → 1.625rem | 1.22 | −0.02em | 600 | Large section titles, reader titles |
| `title` | 1.125rem → 1.25rem | 1.35 | −0.012em | 600 | Card titles, dialog titles |
| `body-lg` | 1.0625rem | 1.7 | — | 400 | Reading text, question stems |
| `body` | 1rem | 1.5 | — | 400 | Interface text |
| `body-sm` | 0.875rem | 1.45 | — | 400 | Secondary interface text |
| `caption` | 0.8125rem | 1.35 | — | 400 | Metadata, explanations |
| `micro` | 0.75rem | 1.2 | 0.08em | 400 | Mono labels (with `.eyebrow`) |
| `mono-lg` | 1.5rem | 1.2 | −0.02em | 400 | Timers, scores |

The four display steps are fluid between a 376px frame and a 1280px frame (`cqi` is 1% of the frame's inline width), each with a fixed fallback declared first. Headings use `text-wrap: balance` and paragraphs use `text-wrap: pretty`.

Long-form text is limited to `--measure` (68ch). Single-column pages are centred inside the content area; a reader pairs a measure-constrained column with an aside.

Unicode superscripts and subscripts in the fixtures (`1/λ⁴`, `H₂O`, `log₂ n`) are rendered as real `<sup>` and `<sub>` in the same font, so they never depend on a fallback font's glyphs.

Meridian Math is a 3 kB companion font for the ten operators that Inter, Inter Tight and JetBrains Mono do not contain. Its outlines are drawn for this system at the weight of Inter Regular, on Inter's maths axis and with Inter's vertical metrics, so an operator sits in the line as the text's own. A `unicode-range` limits it to those ten code points: it is fetched only by a page that uses one and can never affect another character. Without it these operators would fall back to whatever the device has, which is a different face on every platform and nothing at all on some.

## Space, radius and elevation

- **Spacing** is Tailwind's default 4px-based scale. There are no custom spacing tokens.
- **Radius**: `xs` 6px (chips, code), `sm` 10px (controls), `md` 14px (plates), `lg` 20px (sheets on a phone), `xl` 28px.
- **Elevation** is four shadows: `plate` (the card), `raised` (a lifted or hovered card, popovers), `overlay` (dialogs and sheets) and `gold` (the Tutor's one glow). Each has a dark and a light value. Paper has no top-lit edge, so the plate's highlight is transparent there.
- **Targets**: buttons are 40px, 44px and 52px high; icon buttons are 36px and 44px; every interactive row is at least 44px on a touch layout.

## Layout

| Container | Width | What changes |
| --- | --- | --- |
| `@mobile` | 23.5rem (376px) | Defined for large phones; not used by any screen yet |
| `@tablet` | 48rem (768px) | The icon rail replaces the tab bar; dialogs centre; the Tutor becomes a side sheet |
| `@laptop` | 64rem (1024px) | The rail gains labels; content may use two columns |
| `@desktop` | 80rem (1280px) | The Tutor docks beside the content instead of covering it |

| Measure | Value |
| --- | --- |
| `--rail-w` | 16.5rem (264px); collapsed 4.75rem (76px) |
| `--topbar-h` | 3.75rem (60px) |
| `--tabbar-h` | 4.25rem (68px) |
| `--tutor-w` | 26rem (416px) |
| `--container` | 75rem (1200px) |
| `--measure` | 68ch |

The reading region (`#main`) is the only scrolling element, so navigation never moves and a route change can return the reader to the top. Layers are ordered with five z-index steps: rail 20, bar 30, popover 40, overlay 50, toast 60.

## Motion

| Token | Value |
| --- | --- |
| `--dur-micro` | 120ms |
| `--dur-fast` | 180ms |
| `--dur-base` | 260ms |
| `--dur-slow` | 420ms |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` |
| `--ease-emphasized` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` |

Five named animations: `fade-in`, `fade-up`, `sheet-up`, `panel-in` and `shimmer`. A dialog slides up as a sheet on a phone and fades up when it is centred; a side sheet slides in from the edge. The choice follows the frame's width, like the layout itself.

Two switches stop motion, with one result:

- **Reduced motion** — the operating-system setting or the in-app switch sets `data-motion="reduced"`. CSS transitions and animations collapse to 0.01ms. Anything driven from JavaScript (the Tutor's streaming text) is gated by `useMotionOK()`, which mirrors production's `src/lib/motion.ts`, and delivers the whole reply at once.
- **Lite mode** — `data-lite="true"` removes every backdrop filter, the background atmosphere, the plate's edge light and the glow shadows. It is for low-end devices and for anyone who finds blur and grain distracting.

## Components

### Primitives (`src/styles/base.css`)

| Class | What it is |
| --- | --- |
| `.plate` | The one card: a hairline, a top-lit edge and the `plate` shadow |
| `.plate-interactive` | A plate that lifts on hover and settles on press |
| `.eyebrow` | The small mono label that names a section or a context |
| `.hairline` | A one-pixel rule |
| `.skip-link` | The first tab stop on every page |
| `.prose-meridian` | Long-form text: lessons, topics, library excerpts, Tutor replies |

### Interface (`src/components/ui.tsx`, `controls.tsx`)

`Button` (primary, secondary, ghost, gold, danger; three sizes; can render as a link, show a loading state and take icons), `IconButton`, `Plate` and `PlateLink` (default, inset, quiet, raised, selected), `Badge` (seven tones, optional dot), `Meridian` (a labelled progress bar), `Ring`, `Sparkline`, `Countdown`, `Avatar`, `AvatarGroup`, `Eyebrow`, `Kbd`, `PageHeader`, `SectionHeader`, `Metric`, `Skeleton`, `EmptyState`, `ErrorState`, `Input`.

Form controls: `TextField`, `SearchField`, `Select`, `Textarea`, `Switch`, `Checkbox`, `Tabs` with `TabPanel`, and `Segmented` (a radio group with arrow-key navigation).

### Overlays (`src/components/overlay.tsx`)

`Dialog` (a bottom sheet on a phone, centred from tablet up), `Sheet` (bottom on a phone, right-hand panel from tablet up), `Popover` (non-modal, anchored to its trigger) and `ToastProvider` with `useToast`. Both modal overlays trap focus, close on Escape or a click on the scrim, return focus to the opener, and mark the rest of the app `inert` while they are open.

### Content (`src/components/`)

`QuestionCard` with `Options` (one radio group, one tab stop, arrow keys move and choose), `Sitting` (a timed paper with a question map, flagging and a review), `LessonReader`, `LibraryView`, `LibraryReader`, `Blocks` (paragraphs, headings, lists, formulas, worked examples, callouts), `Rich` and `Inline` (a very small Markdown renderer), `DataStates` (loading, empty, error), `ErrorBoundary`.

### Shell and Tutor

`AppShell` (rail, top bar, tab bar, menu, notifications, the floating and docked Tutor), `CommandPalette` (search across lessons, library items, topics, cups and destinations), `ReviewFrame` (the prototype's own viewport, theme and data-state bar; not part of the product), `TutorPanel` with `TutorSheet` and `TutorPromptCard` (three modes: explain, quiz, Socratic; one thread per context; every answer carries its sources).

## Accessibility

- **Focus.** One ring for the whole product: 2px in the theme's ink colour with a 2px offset, on `:focus-visible`. It clears 3:1 on every surface by construction. It is never removed; the element is restyled instead.
- **Keyboard.** Skip link first. `⌘K` or `Ctrl K` opens search, `⌘J` or `Ctrl J` toggles the Tutor. Options, tabs and segmented controls are radio groups or tablists with arrow-key navigation. Dialogs and sheets trap focus and close on Escape.
- **Announcements.** One polite live region (`#gn-live`) for route changes, search counts, Tutor replies, competition events, toasts and setting changes.
- **Semantics.** Landmarks are labelled (`Primary`, `Breadcrumb`, `Tutor`). The current page is marked with `aria-current="page"`. Icon-only controls have an accessible name. Decorative graphics are `aria-hidden`.
- **Contrast.** The floors are listed above and checked by `tools/contrast.mjs`.
- **Motion and rendering.** Reduced motion and Lite mode are described above. Large text sets the root font size to 112.5%, so every rem-based measure and every container breakpoint scales with it.

## Verification

| Check | Command |
| --- | --- |
| Types | `npm run typecheck` |
| Production build | `npm run build` |
| Contrast | `node tools/contrast.mjs` |
| Visual review | `npm run dev`, then use the review bar: viewport presets, theme, forced data state |
