# MinimalistPQ

**Simple, fast, zero-login open-play queue manager for doubles courts.**

MinimalistPQ is built to be used courtside on a phone in one hand—paste a player list (or pull from a Reclub link), tap **Start**, and keep courts moving without spreadsheets, accounts, or cluttered screens. It is intentionally small and straightforward so you can **fork it, tweak it, and run your own version** for your club or group in minutes.

---

## Live demo

Try MinimalistPQ: [https://minimalist-pq.vercel.app/](https://minimalist-pq.vercel.app/)

## What it does

- **Instant setup** — paste any numbered or plain list of players, try **Demo 12**, or fetch from a Reclub event link
- **Live courts** — active court cards with elapsed timers (amber at 15m, red at 20m), optional inline score entry, and one-tap **A Won / B Won**
- **On deck & waiting queue** — auto-staged next matchups with shuffle, staging lock, and fair queue ordering by games played & wait time
- **Tap-to-swap & pair locking** — tap any two players across courts, on deck, or the queue to swap them; lock pairs so they stay together (with hold or break on partner rest)
- **Board & roster** — sortable standings (`Wins`, `Win %`, `± Diff`), copyable summary text, editable match history, late joiners (`0G` or median games), optional `A / B` skill tiers, and **In / Rest / Left** status toggles
- **Forgiving by default** — built-in Undo stack for accidental taps
- **Installable PWA** — works offline after first load and installs cleanly to phone home screens
- **Local-only state** — powered by Zustand in the browser (no backend, no database, no login)

---

## Quick start

```bash
npm install
npm run dev
```

Open the local URL printed by Vite and tap **Demo 12** → **Start Session (12)** to try it immediately.

### Build & preview production (with PWA service worker)

```bash
npm run build
npm run preview
```

---

## Install on your phone (PWA)

Once deployed over HTTPS (or tested on `localhost`):

- **Android (Chrome / Edge):** Tap the **Install** button on the Setup screen (or browser menu → **Install app**).
- **iOS (Safari):** Tap **Share** → **Add to Home Screen**.

---

## Deploy your own copy to Vercel

1. **Fork** this repository on GitHub.
2. Import your fork in [Vercel](https://vercel.com/new).
3. Deploy — `vercel.json` already configures Vite (`npm run build` → `dist`), SPA routing, and proper headers for `sw.js` and `manifest.webmanifest`.

---

## Fork & customize

Everything lives in a compact React 19 + TypeScript + Vite + Tailwind CSS v4 codebase:

| Want to change… | Look here |
|---|---|
| Colors, typography, borders, animations | `src/index.css` & `DESIGN.md` |
| App shell, navigation & tap-to-swap handler | `src/App.tsx` |
| Views (Setup, Live, Board, Roster) | `src/components/` |
| Session state, Undo stack & settings | `src/store/useSessionStore.ts` |
| Queue fairness & matchmaking rules | `src/utils/matchmaking.ts` |
| Player list & Reclub URL parsing | `src/utils/parser.ts` |
| Leaderboard sorting & copyable summary | `src/utils/format.ts` |
| PWA name, colors & icons | `public/manifest.webmanifest` & `public/icons/` |
| Offline caching strategy | `public/sw.js` |

### Common tweaks people make

- Change timer warning thresholds (`15` / `20` mins) in `src/components/LiveView.tsx`
- Customize the default court count or demo roster in `src/components/SetupView.tsx`
- Swap the palette or fonts in `src/index.css` and `index.html`
- Adjust the matchmaking priority or pair-handling rules in `src/utils/matchmaking.ts`
