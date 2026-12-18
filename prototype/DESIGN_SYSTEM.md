# Accretion — the Gnostiri design system

Accretion is the design system behind the Gnostiri prototype: two themes, one accent contract per division, a per-division *temper* (how tight, how round, how large), and a small set of primitives that every screen is built from. This file is the written reference. The running reference is the **Design system** page inside the prototype (`#/system`), which shows every token and component in the current theme.

| Layer | File |
| --- | --- |
| Tokens | [`src/styles/tokens.css`](src/styles/tokens.css) |
| Tailwind mapping | [`tailwind.config.ts`](tailwind.config.ts) |
| Shared surfaces and motion rules | [`src/styles/base.css`](src/styles/base.css) |
| Mathematical operators | [`src/assets/gnostiri-math.woff2`](src/assets/gnostiri-math.woff2), drawn by [`tools/build-math-font.py`](tools/build-math-font.py) |
| Contrast audit | [`tools/contrast.mjs`](tools/contrast.mjs) |

## Principles

1. **A theme is an attribute, never a second set of components.** `data-theme="dark"` ("Midnight", the default) and `data-theme="light"` ("Paper") swap token values under the same markup.
2. **The accent is the place.** The shell sets `data-dest` on the app frame; every accent token resolves from it, so a component never knows which division it is in.
3. **Temper is the same components at three settings.** University is tight and square (research, density), High School is round and large (approachable, thumb-first), Discovery is open and soft (exploratory). Radius, control height and workspace padding resolve from `data-dest`; nothing else about a component changes.
4. **Gold is the light of the mark's accretion disk.** It is the AI's presence and moments of insight — traces, proposals, annotations. It is never a general accent and never fills a large area. The brand mark itself is always Solar Gold `#F5A623`.
5. **AI surfaces are opaque on purpose.** Anything the AI authored sits on `--ai-surface`, a measured colour that never composites over the page, so contrast against it is auditable.
6. **One card, one focus ring, one live region.** A plate is the only card. The focus ring is the theme's ink colour everywhere. Every announcement goes through a single polite live region.
7. **Layout follows the frame, not the window.** Responsive variants are container queries on the app frame, which is what lets the review bar show the same running app at phone, tablet and desktop widths.
8. **Motion carries meaning or it is not there.** Transitions are short, and both the operating-system setting and the in-app switch stop them.
9. **Every state is designed.** Loading, empty, error, disabled, pressed, focus, selected, streaming and abstained all have a defined appearance.

## Colour

### Layers

1. **Primitives** — surfaces, text and hairlines, stored as RGB channel triples so Tailwind opacity modifiers (`bg-surface/60`, `border-line/40`) work.
2. **Semantic** — the division accent, gold, the AI surfaces, status and subject colours.
3. **Component** — radius, elevation, motion, layout measures and the division temper.

Token names match production's `src/app/globals.css` wherever the meaning is the same (`--bg`, `--surface`, `--border`, `--text-muted`, `--gold-text`), so this file can be diffed against the app rather than translated.

### Primitives and semantic colours

| Token | Tailwind | Midnight | Paper | Used for |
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
| `--ai-surface` | `ai-surface` | `#212135` | `#FFFAEE` | The ground behind anything the AI authored |
| `--ai-surface-2` | `ai-surface-2` | `#2D2B3E` | `#FAF0DA` | Raised inside an AI surface |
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

The shell sets `data-dest="university" | "highschool" | "discovery"` on the frame. Five tokens resolve from it. A component uses `bg-accent`, `text-on-accent`, `text-accent-text` and never a division colour directly.

| Division | Theme | `--accent` | `--accent-hover` | `--on-accent` | `--accent-text` | `--accent-2` |
| --- | --- | --- | --- | --- | --- | --- |
| University | Midnight | `#668BFF` | `#82A0FF` | `#0A1530` | `#82A0FF` | `#B59AFF` |
| University | Paper | `#315CFF` | `#254BE6` | `#FFFFFF` | `#2547D6` | `#6D28D9` |
| High School | Midnight | `#42D6DC` | `#6EE6EB` | `#081022` | `#42D6DC` | `#54E0BE` |
| High School | Paper | `#0E7490` | `#0B6078` | `#FFFFFF` | `#067682` | `#047857` |
| Discovery | Midnight | `#B59AFF` | `#C9B4FF` | `#0A1530` | `#B59AFF` | `#F4A0D6` |
| Discovery | Paper | `#6B3FD0` | `#5B21B6` | `#FFFFFF` | `#6B3FD0` | `#BE185D` |

`--hs-accent`, `--uni-accent` and `--disc-accent` exist for the one place where all three divisions are visible at once: the switcher in the rail and the menu.

### Temper

The same components, three settings. Nothing else changes between divisions.

| | University | High School | Discovery |
| --- | --- | --- | --- |
| Character | Tight, square — research and density | Round, large — approachable, thumb-first | Open and soft — exploratory |
| Radius `xs → xl` | 4 · 8 · 12 · 18 · 26 px | 8 · 14 · 20 · 26 · 32 px | 6 · 12 · 18 · 28 · 36 px |
| Controls `sm / md / lg` | 36 · 40 · 46 px | 40 · 48 · 52 px | 38 · 44 · 50 px |
| Workspace pad / gap | 20 · 16 px | 24 · 20 px | 28 · 24 px |
| Row height | 44 px | 52 px | 48 px |

Tailwind's `rounded-*`, `h-control-*` and `ws` spacing read these tokens, so a component picks a size class and the division decides how round and how large it is.

### Rules

- A component never names a hex value. A new colour needs a token first, and a token needs an entry in `tools/contrast.mjs`.
- Text on `bg`, `surface` and `surface-2` uses `text`, `text-muted` or `text-subtle`. Nothing smaller than `text-subtle` is used for information.
- `text-disabled` is decorative. It is only ever paired with the disabled state, which is announced by the control itself.
- Hover, active and selected are overlays (`--fill-hover`, `--fill-active`, `--fill-selected`), so there is no fourth surface to maintain.
- The brand mark is always Solar Gold `#F5A623` on `#0A0F1E`, in both themes. It, the browser's theme-colour tag and the prototype's review bar are the only places a literal colour appears; the review bar is not part of the product.

### Contrast

Every text pair clears 4.5:1 and primary text clears 7:1. Control boundaries clear 3:1, form-control borders clear 4.5:1, an accent or gold fill clears 3:1 against its ground, and ink on an accent or gold fill clears 4.5:1. Text on the AI surfaces is measured like any other pair. The table is generated: `node tools/contrast.mjs --markdown`.

| Pair | Foreground | Background | Midnight | Paper | Floor |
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
| Primary text | `text` | `ai-surface` | 15.75:1 | 14.27:1 | 7:1 |
| Secondary text | `text-muted` | `ai-surface` | 7.88:1 | 5.99:1 | 4.5:1 |
| Lowest text step | `text-subtle` | `ai-surface` | 6.42:1 | 5.15:1 | 4.5:1 |
| Placeholder | `text-placeholder` | `ai-surface` | 6.42:1 | 5.15:1 | 4.5:1 |
| Link | `link` | `ai-surface` | 7.85:1 | 6.83:1 | 4.5:1 |
| Gold text | `gold-text` | `ai-surface` | 10.99:1 | 7.18:1 | 4.5:1 |
| Success text | `success-text` | `ai-surface` | 11.21:1 | 6.19:1 | 4.5:1 |
| Warning text | `warning-text` | `ai-surface` | 10.99:1 | 6.81:1 | 4.5:1 |
| Danger text | `danger-text` | `ai-surface` | 6.90:1 | 6.37:1 | 4.5:1 |
| Info text | `info-text` | `ai-surface` | 7.85:1 | 6.83:1 | 4.5:1 |
| Subject · physics | `subj-physics` | `ai-surface` | 9.44:1 | 5.70:1 | 4.5:1 |
| Subject · chem | `subj-chem` | `ai-surface` | 9.59:1 | 7.38:1 | 4.5:1 |
| Subject · bio | `subj-bio` | `ai-surface` | 7.29:1 | 6.72:1 | 4.5:1 |
| Subject · math | `subj-math` | `ai-surface` | 7.31:1 | 8.62:1 | 4.5:1 |
| Subject · cs | `subj-cs` | `ai-surface` | 8.91:1 | 5.14:1 | 4.5:1 |
| Subject · econ | `subj-econ` | `ai-surface` | 10.99:1 | 6.81:1 | 4.5:1 |
| Subject · english | `subj-english` | `ai-surface` | 10.61:1 | 5.99:1 | 4.5:1 |
| Primary text | `text` | `ai-surface-2` | 13.76:1 | 13.13:1 | 7:1 |
| Secondary text | `text-muted` | `ai-surface-2` | 6.88:1 | 5.51:1 | 4.5:1 |
| Lowest text step | `text-subtle` | `ai-surface-2` | 5.61:1 | 4.73:1 | 4.5:1 |
| Placeholder | `text-placeholder` | `ai-surface-2` | 5.61:1 | 4.73:1 | 4.5:1 |
| Link | `link` | `ai-surface-2` | 6.86:1 | 6.28:1 | 4.5:1 |
| Gold text | `gold-text` | `ai-surface-2` | 9.60:1 | 6.61:1 | 4.5:1 |
| Success text | `success-text` | `ai-surface-2` | 9.80:1 | 5.69:1 | 4.5:1 |
| Warning text | `warning-text` | `ai-surface-2` | 9.60:1 | 6.27:1 | 4.5:1 |
| Danger text | `danger-text` | `ai-surface-2` | 6.03:1 | 5.85:1 | 4.5:1 |
| Info text | `info-text` | `ai-surface-2` | 6.86:1 | 6.28:1 | 4.5:1 |
| Subject · physics | `subj-physics` | `ai-surface-2` | 8.25:1 | 5.24:1 | 4.5:1 |
| Subject · chem | `subj-chem` | `ai-surface-2` | 8.37:1 | 6.78:1 | 4.5:1 |
| Subject · bio | `subj-bio` | `ai-surface-2` | 6.37:1 | 6.18:1 | 4.5:1 |
| Subject · math | `subj-math` | `ai-surface-2` | 6.38:1 | 7.93:1 | 4.5:1 |
| Subject · cs | `subj-cs` | `ai-surface-2` | 7.78:1 | 4.73:1 | 4.5:1 |
| Subject · econ | `subj-econ` | `ai-surface-2` | 9.60:1 | 6.27:1 | 4.5:1 |
| Subject · english | `subj-english` | `ai-surface-2` | 9.26:1 | 5.51:1 | 4.5:1 |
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
| The scholar voice | Newsreader Variable | Everything the AI authored, and the titles of what it wrote — `.scholar`, `text-scholar-*` |
| Eyebrows, formulas, code, numerals | JetBrains Mono Variable | Tabular figures, so timers and scores do not jitter |
| Mathematical operators | Gnostiri Math | The ten operators the other faces do not contain: `→ √ ∝ ≈ ≠ ≡ ≤ ≥ ⌈ ⌉` |

| Step | Size | Line height | Tracking | Weight | Used for |
| --- | --- | --- | --- | --- | --- |
| `display-xl` | 2.25rem → 3rem | 1.08 | −0.03em | 600 | The one page title on a division home |
| `display-lg` | 1.75rem → 2.25rem | 1.14 | −0.025em | 600 | Page titles |
| `display-md` | 1.375rem → 1.625rem | 1.22 | −0.02em | 600 | Large section titles, reader titles |
| `title` | 1.125rem → 1.25rem | 1.35 | −0.012em | 600 | Card titles, dialog titles |
| `body-lg` | 1.0625rem | 1.7 | — | 400 | Reading text, question stems |
| `body` | 1rem | 1.5 | — | 400 | Interface text |
| `body-sm` | 0.875rem | 1.45 | — | 400 | Secondary interface text |
| `caption` | 0.8125rem | 1.35 | — | 400 | Metadata, explanations |
| `micro` | 0.75rem | 1.2 | 0.08em | 400 | Mono labels (with `.eyebrow`) |
| `mono-lg` | 1.5rem | 1.2 | −0.02em | 400 | Timers, scores |
| `scholar-xl` | 1.875rem → 2.5rem | 1.14 | −0.02em | 500 | Titles of AI-authored works |
| `scholar-lg` | 1.375rem → 1.625rem | 1.28 | −0.012em | 500 | AI-authored section titles |
| `scholar` | 1.125rem | 1.72 | — | 400 | AI-authored reading text |
| `scholar-sm` | 1rem | 1.62 | — | 400 | AI-authored inline voice |

The four display steps and the scholar-xl/lg steps are fluid between a 376px frame and a 1280px frame (`cqi` is 1% of the frame's inline width), each with a fixed fallback declared first. Headings use `text-wrap: balance` and paragraphs use `text-wrap: pretty`.

Long-form text is limited to `--measure` (68ch). Single-column pages are centred inside the content area; a workspace pairs a measure-constrained column with a 24rem intelligence rail.

Unicode superscripts and subscripts in the fixtures (`μ₀Ir/(2πR²)`, `H₂O`, `log₂ n`) are rendered as real `<sup>` and `<sub>` in the same font by `Inline`, so they never depend on a fallback font's glyphs.

Gnostiri Math is a 3 kB companion font for the ten operators that Inter, Inter Tight, JetBrains Mono and Newsreader do not contain. Its outlines are drawn for this system at the weight of Inter Regular, on Inter's maths axis and with Inter's vertical metrics, so an operator sits in the line as the text's own. A `unicode-range` limits it to those ten code points: it is fetched only by a page that uses one and can never affect another character. Without it these operators would fall back to whatever the device has, which is a different face on every platform and nothing at all on some.

## Space, radius and elevation

- **Spacing** is Tailwind's default 4px-based scale, plus the temper's `ws` (workspace gap) and `ws-pad` (workspace padding).
- **Radius** comes from the temper (`rounded-xs` … `rounded-xl`); `rounded-full` is 9999px everywhere.
- **Targets**: the temper's control heights (36–52px by size and division), icon buttons at 36px and 44px, and every interactive row at least 44px on a touch layout.
- **Elevation** is four shadows: `plate` (the card), `raised` (a lifted or hovered card, popovers), `overlay` (dialogs and sheets) and `gold` (one glow, for the AI's mark). Each has a dark and a light value. Paper has no top-lit edge, so the plate's highlight is transparent there.
- **Atmosphere** — `--aurora-*`, `--grain-opacity`, `--edge-light`, `--star-opacity` — is the ground behind the app: a slow aurora on division homes, grain on Midnight, a starfield in Discovery. Lite mode and focus mode remove all of it.

## Layout

| Container | Width | What changes |
| --- | --- | --- |
| `@mobile` | 23.5rem (376px) | Defined for large phones; the phone layout is fluid below it |
| `@tablet` | 48rem (768px) | The icon rail replaces the tab bar; dialogs centre; sheets come from the edge |
| `@laptop` | 64rem (1024px) | Workspaces may use two columns: content plus the 24rem intelligence rail |
| `@desktop` | 80rem (1280px) | The rail expands to its labelled 17rem; sticky asides and wider measures |

| Measure | Value |
| --- | --- |
| `--rail-w` | 17rem (272px); collapsed 4.75rem (76px) |
| `--topbar-h` | 3.75rem (60px) |
| `--tabbar-h` | 4.25rem (68px) |
| `--aside-w` | 24rem (384px) — the intelligence rail |
| `--container` | 80rem (1280px) |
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

Six named animations: `fade-in`, `fade-up`, `sheet-up`, `panel-in`, `shimmer` (loading) and `orbit` (the AI's busy mark). A dialog slides up as a sheet on a phone and fades up when it is centred; a side sheet slides in from the edge. The choice follows the frame's width, like the layout itself.

Two switches stop motion, with one result:

- **Reduced motion** — the operating-system setting or the in-app switch sets `data-motion="reduced"`. CSS transitions and animations collapse to 0.01ms. Anything driven from JavaScript (the AI's staged traces, streaming text) is gated by `useMotionOK()` in `lib/store.tsx`, which mirrors production's `src/lib/motion.ts`, and delivers the whole sequence at once.
- **Lite mode** — `data-lite="true"` removes every backdrop filter, the background atmosphere, the plate's edge light and the glow shadows. It is for low-end devices and for anyone who finds blur and grain distracting.

Focus mode (`⌘.` / `Ctrl .`) is a third, temporary switch: it steps the navigation back and removes the atmosphere, for the times when the work is all that should be on screen.

## Components

### Primitives (`src/styles/base.css`)

| Class | What it is |
| --- | --- |
| `.plate` | The one card: a hairline, a top-lit edge and the `plate` shadow |
| `.plate-interactive` | A plate that lifts on hover and settles on press |
| `.lens` | A focused reading pane: a plate with a softer inner light |
| `.ai-surface` / `.ai-edge` | The ground behind anything the AI authored, and a gold light on one edge of it |
| `.board` | The Professor's writing surface: a plate with a faint dot grid |
| `.field` | Discovery's starfield: a handful of fixed stars, never a texture |
| `.eyebrow` | The small mono label that names a section or a context |
| `.hairline` | A one-pixel rule |
| `.skip-link` | The first tab stop on every page |
| `.atmosphere` | The slow ground behind division homes (aurora, grain, stars) |
| `.prose` | The student's reading text: lessons, PDFs, transcripts |
| `.scholar` | Gnostiri's own voice — everything the AI authored, set in Newsreader |

### Interface (`src/components/ui.tsx`, `controls.tsx`)

`Button` (primary, secondary, ghost, gold, danger; three sizes; can render as a link, show a loading state and take icons), `IconButton`, `Plate` and `PlateLink` (default, inset, quiet, raised, selected), `Badge` (seven tones, optional dot), `Chip` (a toggle with `aria-pressed`), `Progress`, `Ring`, `Sparkline`, `Countdown`, `Avatar`, `AvatarGroup`, `Eyebrow`, `Kbd`, `PageHeader`, `SectionHeader`, `Metric`, `Skeleton`, `EmptyState`, `ErrorState`, `Meter`, `Input`.

Form controls: `TextField`, `SearchField`, `Select`, `Textarea`, `Switch`, `Checkbox`, `Tabs` with `TabPanel`, and `Segmented` (a radio group with arrow-key navigation).

### Overlays (`src/components/overlay.tsx`)

`Dialog` (a bottom sheet on a phone, centred from tablet up), `Sheet` (bottom on a phone, side panel from tablet up), `Popover` (non-modal; measured on open so it starts under its trigger and never leaves the viewport) and `ToastProvider` with `useToast`. Both modal overlays trap focus, close on Escape or a click on the scrim, return focus to the opener, and mark the rest of the app `inert` while they are open.

### Content (`src/components/`)

`Blocks` (paragraphs, headings, lists, formulas, worked examples, callouts) with `Diagram`, `Inline` (a very small Markdown renderer: `**bold**`, `` `code ``, sub/superscripts, Unicode scripts), `DataStates` with `RetryButton` (loading, empty, error), `ErrorBoundary`.

### The AI's surfaces (`src/components/ai/`)

`Trace` (what Gnostiri did, step by step, with a stop/cancel control), `Proposal` with `useDecision`, `Diff` (a change you accept or reject), `AskBox` with `useGroundedAsk`, `matchAsk` and `Abstain` (answers only when the evidence on the page supports it), `Cite`, `Cited`, `Anchor`, `Byline` (inline provenance).

### Workspaces and shell

`Workspace.tsx` — `WorkspaceHeader`, `ContextPicker`, `Split` (one container-query DOM, panes hidden not unmounted), `WorkspaceSkeleton`. `AppShell` (rail, top bar, tab bar, division switcher, focus mode), `CommandPalette` (`⌘K`), `ReviewFrame` (the prototype's own viewport, theme and data-state bar; not part of the product), `brand.tsx` (`Mark`, `Orbit`, `Wordmark`).

## Accessibility

- **Focus.** One ring for the whole product: 2px in the theme's ink colour with a 2px offset, on `:focus-visible`. It clears 3:1 on every surface by construction. It is never removed; the element is restyled instead.
- **Keyboard.** Skip link first. `⌘K` / `Ctrl K` opens search, `⌘.` / `Ctrl .` toggles focus mode, Escape leaves focus mode or closes the topmost overlay. Options, tabs and segmented controls are radio groups or tablists with arrow keys; the concept map moves with arrow keys; the collapsed rail's items show a name on hover *and* on keyboard focus.
- **Announcements.** One polite live region (`#gn-live`) for route changes, verdicts, toasts and setting changes, plus the top bar's status line ("Gnostiri is working: …") while a task runs.
- **Semantics.** Landmarks are labelled (`Primary`, `Breadcrumb`). The current page is marked with `aria-current="page"`. Icon-only controls have an accessible name. Decorative graphics are `aria-hidden`.
- **Contrast.** The floors are listed above and checked by `tools/contrast.mjs`.
- **Motion and rendering.** Reduced motion, Lite mode and focus mode are described above. Large text sets the root font size to 112.5%, so every rem-based measure and every container breakpoint scales with it.

## Verification

| Check | Command |
| --- | --- |
| Types | `npm run typecheck` |
| Production build | `npm run build` |
| Contrast | `node tools/contrast.mjs` |
| Visual review | `npm run dev`, then use the review bar: viewport presets, theme, forced data state |
