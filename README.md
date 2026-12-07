# Life Reset 2027

**Rebuild. Restore. Rise.**  
*Health. Mind. Family. Growth. Independence.*

Life Reset 2027 is a calm, open-access, mobile-first personal lifestyle management web application (PWA) built with React, TypeScript, and Tailwind CSS. It requires **no login, no Firebase, and zero API keys or secrets**—everything is stored locally on the user's mobile phone or browser using IndexedDB (with `localStorage` fallback) and works offline.

---

## Core Design & Privacy Principles

- **Open for Everyone, Private on Your Device:** No sign-up or Google login required. All records stay directly on the user's phone/browser and are never sent to an external server.
- **Zero Secrets or API Keys:** 100% client-side static PWA with deterministic rule-based coaching (**My Life Coach**) and zero external API costs.
- **Calm & Supportive:** Zero guilt, zero punitive streaks, zero combined worth/health/parenting scores.
- **Honest Data Only:** No invented health metrics, no fabricated trends, and no assumed 28-day menstrual cycles.
- **Portable Backups Anytime:** Real downloadable A4 PDF reports, RFC-4180 CSV sheets, versioned JSON backups, and ZIP archives with validated Merge/Replace restore so users can move phones or archive data anytime.
- **India-Friendly Defaults:** `Asia/Kolkata` timezone, `INR`, `DD MMM YYYY` date formatting, `kg` / `cm`, Indian vegetarian starter meal template, and English / हिन्दी / Hinglish interface options.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Local Mobile Storage:** Browser IndexedDB (`life-reset-2027-local-db`) with `localStorage` fallback and `navigator.storage.persist()` durability request
- **Charts (Lazy-Loaded):** Recharts
- **Exports & Archives (Lazy-Loaded):** `jspdf`, `jspdf-autotable`, `jszip`
- **PWA:** `vite-plugin-pwa` (Web App Manifest, 192/512/maskable/Apple touch icons, offline shell caching)

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run local development server (port 3000)
npm run dev

# Type-check
npm run lint

# Build production bundle
npm run build
```

See `DEVELOPMENT_STATUS.md` for the full feature matrix, Release 2–4 roadmap, and known limitations.
