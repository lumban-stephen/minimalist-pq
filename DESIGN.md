---
world: design-annual-s-plate-section
mode: operate
platform: web
---

# Design System — MinimalistPQ

## Visual Direction

**Editorial Club Sheet** — an uncoated near-white stock aesthetic (`#F5F4F6`) drifting subtly from warm (`#FAF6F5`) at top-left to cool sage (`#EEF3EF`) at bottom-right. Built for bright outdoor courtside legibility and fast one-handed mobile operation.

- Zero-radius rectilinear plates (`0px` border radius) instead of rounded SaaS cards
- Crisp `1px` structural hairline rules (`#C9C7C4` outer, `#DFDDDA` inner)
- Charcoal ink (`#16181A`, never pure black)
- Single periwinkle-indigo seal accent (`#DCDDF3` surface, `#1E2356` deep indigo ink, `#9DA2CF` border)
- Signature print furniture: circular `PQ` monogram mark, corner `+` registration marks (`.reg-plate`), and subtle `8px` dot-matrix accent in quiet header space

## Color Tokens

| Token | Hex | Role |
|---|---|---|
| `--color-paper` | `#F5F4F6` | Neutral uncoated page ground |
| `--color-paper-warm` | `#FAF6F5` | Top-left radial warmth drift |
| `--color-paper-cool` | `#EEF3EF` | Bottom-right radial sage drift |
| `--color-plate` | `#FCFCFB` | Primary rectilinear card/plate surface |
| `--color-ink` | `#16181A` | Primary ink, Team A win action, active nav |
| `--color-ink-muted` | `#4F5256` | Secondary labels and metadata (≥7:1 on paper) |
| `--color-hairline` | `#C9C7C4` | Outer borders and section rules |
| `--color-hairline-soft` | `#DFDDDA` | Internal row and column dividers |
| `--color-seal` | `#DCDDF3` | Seal accent fill, paired badges, Team B tint |
| `--color-seal-ink` | `#1E2356` | Team B ink, Team B win action, seal text |
| `--color-seal-border` | `#9DA2CF` | Team B / paired input & badge border |
| `--color-warn-bg` | `#FDF1E6` | 15m+ timer / rest state tint |
| `--color-warn-ink` | `#8A3610` | 15m+ timer / rest state ink |
| `--color-warn-border` | `#C97A46` | 15m+ timer / locked staging border |
| `--color-crit-bg` | `#FCECEC` | 20m+ overdue timer tint |
| `--color-crit-ink` | `#8C1D1D` | Overdue timer & destructive action ink |
| `--color-crit-border` | `#C66868` | Overdue timer border |

## Typography

- **Sans (`--font-sans`):** `Hanken Grotesk` (400, 500, 600, 700, 800) — player names, headings, form inputs, primary readable copy.
- **Mono (`--font-mono`):** `Geist Mono` (400, 500, 600, 700) — tabular timers, scores, match counts, court numbers, navigation tabs, uppercase button labels (`0.1em–0.14em` tracking).
- **Tabular numerals:** Applied via `.tabular-nums` on every counter, timer, score, and leaderboard column.

## Component Language

- **Header:** Sticky `64px` hairline bar with circular `PQ` mark, 0-radius segmented navigation (`LIVE` / `BOARD` / `ROSTER`), and `40×40` Undo button.
- **Plates (`.reg-plate`):** Full `1px` bordered `#FCFCFB` containers with subtle corner `+` registration marks and internal hairline dividers—zero drop shadows.
- **Player Chips:** Rectilinear interactive buttons (`44px` default, `38px` compact) with instant invert states: Team A (`#FCFCFB` / `#16181A`), Team B (`#ECEEF9` / `#1E2356`), Swap Selected (solid `#16181A` inverted), Pair Selected (`#DCDDF3` / `#1E2356`).
- **Buttons:** Sharp 0-radius rectangles with uppercase mono labels and snappy `100ms` color-invert transitions.
- **Empty / Open / Rest States:** Dashed `1px` `#9D9A96` borders (structural non-color differentiation).
- **Motion:** Fast `100ms` transitions for hover/active inversions; full `prefers-reduced-motion` support preserved.

## Accessibility

- High-contrast outdoor daylight palette with body and micro-label contrast ≥4.5:1 (primary `#16181A`, muted `#4F5256`, Team B `#1E2356`).
- Keyboard `focus-visible` outlines (`2px solid #16181A`, `2px` offset) on all interactive elements.
- Generous courtside tap targets (`38px–56px` heights).
- Browser surfaces themed from palette (`::selection`, `caret-color`, `theme-color`).
