---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/components/SetupView.tsx","src/components/LiveView.tsx","src/components/BoardView.tsx","src/components/RosterView.tsx","src/components/PlayerChip.tsx","src/components/ToastBar.tsx","src/index.css"]
---

# Surface Brief: MinimalistPQ

- **Scope:** Full app — `SetupView`, `LiveView`, `BoardView`, `RosterView`, `PlayerChip`, `ToastBar`, `App` shell
- **Mode:** Operate
- **Audience:** Open-play organizers and club hosts running doubles queues courtside on a phone in bright daylight
- **Job:** Move players from a pasted list/Reclub link onto live courts, on-deck matchups, and a fair waiting queue in 1–2 taps with zero clutter

## Direction contract

- **THESIS:** An uncoated editorial club sheet on warm-mineral near-white stock (`#F5F4F6`) replaces generic rounded Tailwind cards with razor-sharp 0-radius plates, 1px `#C9C7C4` hairline grids, and `#16181A` charcoal actions.
- **OWN-WORLD:** Drifting matte paper ground (`#FAF6F5` → `#F5F4F6` → `#EEF3EF`), `#16181A` ink, `#C9C7C4` 1px structural rules, single periwinkle-indigo seal accent (`#DCDDF3` surface / `#1E2356` ink), circular `PQ` mark, corner `+` registration marks on live court plates, Hanken Grotesk for names/headings, and Geist Mono for tabular timers, scores, and uppercase micro-labels.
- **STORY:** Hosts open directly to paste players or load Demo 12, start immediately, scan live courts/timers at arm's length, tap-to-swap or lock pairs cleanly, record wins/scores with instant Undo, and share a crisp screenshot-ready leaderboard.
- **FIRST VIEWPORT:** Sticky 60px top bar with circular `PQ` monogram, crisp 0-radius segmented navigation (`Live` / `Board` / `Roster`), and Undo button; immediately below, full-width rectilinear Active Court plates separated by hairlines, followed by On Deck staging and Waiting Queue rows.
- **FORM:** Editorial Club Sheet (`design-annual-s-plate-section`), competitive challenger from Round 2, seed:198d79a80bb9ef13.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
