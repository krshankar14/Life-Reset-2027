# Life Reset 2027

**One day at a time. One better life.**

Life Reset 2027 is a calm, mobile-first personal lifestyle and routine management web app (PWA). It works completely offline with **no login, no cloud accounts, and zero API keys**—all your personal records stay privately on your own phone or browser.

---

## What's Inside

- **Calm Home Dashboard:** Current transformation phase tracker, quick daily energy check-in, and 15 clean life management modules:
  - `Daily Planner`, `My Roadmap`, `Checklists`
  - `My Health`, `Nutrition`, `Sleep`
  - `Caffeine`, `Fitness`, `Mental Wellness`
  - `Children`, `Household`, `Relationship`
  - `My Career`, `Independence`, `My Progress`
- **Personal Life Coach:** Gentle, deterministic on-device suggestions, daily top-3 priorities, and weekly check-ins with zero external AI calls or API costs.
- **Soft Light & Calm Dark Modes:** Toggle themes anytime for comfortable daytime or nighttime use.
- **One-Tap Local Backup & Restore:** Save a complete `.json` backup file straight to your phone under **Profile → Settings & Local Backup**, and upload the same file anytime to restore or merge your data.
- **Multi-Format Exports:** Download clean A4 PDF reports, CSV sheets, JSON snapshots, or ZIP archives whenever you want.
- **Installable PWA:** Add to your mobile Home Screen for a full-screen, offline-ready app experience.

---

## Privacy & Data Storage

- **100% On-Device:** All data is stored locally in your browser's **IndexedDB** (with `localStorage` fallback). Nothing is sent to any external server.
- **No Secrets Required:** Safe to host directly from Git—no `.env` secrets, Firebase config, or third-party API keys are used.
- **Keep Your Data Safe:** Because browser storage can be wiped if you clear *Cookies & site data*, use **Settings → One-Tap Backup** periodically to keep a copy in your phone's local storage.

---

## Tech Stack

- **UI:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Build & PWA:** Vite 8, `vite-plugin-pwa`
- **Charts & Exports:** Recharts, `jspdf`, `jspdf-autotable`, `jszip` (lazy-loaded)

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (http://localhost:3000)
npm run dev

# 3. Type-check the project
npm run lint

# 4. Build for production
npm run build
```

### Deploying

Since Life Reset 2027 is a pure static frontend app with no backend or environment variables, you can deploy the `dist/` folder directly to **GitHub Pages**, **Vercel**, **Netlify**, or **Cloudflare Pages**.

---

Created with ❤️ by [Curious Kumar](https://curiouskumar.com)
