# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Open-play organizers and club hosts running live court queues on their phone courtside.

## Product Purpose
MinimalistPQ lets hosts run doubles open-play sessions with minimal friction—getting players from a pasted list or Reclub link onto live courts, on-deck matchups, and a waiting queue in seconds. Success means hosts spend less time fiddling with spreadsheets, whiteboards, or cluttered apps and keep courts moving smoothly.

## Positioning
Fast, tap-first queue management with zero clutter: instant tap-to-swap players across courts/queue, pair locking, and Reclub paste/import without accounts or setup overhead.

## Operating Context
Used on a phone outdoors or courtside between games, often one-handed and in bright light, where speed and legibility matter most. Hosts manage multiple active courts, on-deck slots, a waiting queue, player availability/rest status, optional scores/leaderboard, and quick undo when a tap goes wrong.

## Capabilities and Constraints
- Mobile-first web app with a focused single-column courtside layout (`max-w-lg`)
- Local browser state (Zustand store, no login or backend required)
- Preserves Reclub URL import / raw text player parsing, Demo 12 quick-start, pair locking, optional skill tiers, live match timers, optional score entry, Board leaderboard, Roster management, and Undo stack
- Core navigation views: Setup (pre-session), Live, Board, and Roster

## Brand Commitments
- Name: MinimalistPQ
- Monogram mark: `PQ`
- Tagline: `Open-Play Queue`

## Evidence on Hand
- Working React 19 + TypeScript + Vite + Tailwind CSS v4 app in `src/`
- Views: `src/components/SetupView.tsx`, `src/components/LiveView.tsx`, `src/components/BoardView.tsx`, `src/components/RosterView.tsx`
- No external marketing claims, testimonials, or backend analytics exist in the repo

## Product Principles
- **Speed over ceremony:** Every common courtside action (finish match, swap player, fill court, undo) takes one or two taps.
- **Zero clutter:** Only show controls and state that help the host keep courts moving right now.
- **Forgiving by default:** Keep undo immediately accessible and avoid destructive surprises.
- **No login friction:** Open the app, paste players, and start playing immediately.

## Accessibility & Inclusion
- Keyboard focus-visible outlines and `prefers-reduced-motion` support are present in `src/index.css`
- Generous tap targets and readable contrast for courtside mobile use
