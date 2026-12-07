# Life Reset 2027

**Rebuild. Restore. Rise.**  
*Health. Mind. Family. Growth. Independence.*

Life Reset 2027 is a calm, private, mobile-first personal lifestyle management web application (PWA) built with React, TypeScript, Tailwind CSS, and Firebase (Google Sign-In + Cloud Firestore).

---

## Core Design & Privacy Principles

- **Calm & Supportive:** Zero guilt, zero punitive streaks, zero combined worth/health/parenting scores.
- **Honest Data Only:** No invented health metrics, no fabricated trends, and no assumed 28-day menstrual cycles.
- **Owner-Isolated Privacy:** Every personal record is stored under `/users/{userId}/...` in Cloud Firestore and protected by deny-by-default security rules. Menstrual records and private notes enforce `privateOnly: true` and are excluded from PDF/CSV exports unless explicitly opted in.
- **Zero External AI Costs in Release 1:** **My Life Coach** operates 100% deterministically on your own logged state with zero external API calls.
- **India-Friendly Defaults:** `Asia/Kolkata` timezone, `INR`, `DD MMM YYYY` date formatting, `kg` / `cm`, Indian vegetarian starter meal template, and English / हिन्दी / Hinglish interface options.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Auth & Database:** Firebase Authentication (Google Sign-In) & Cloud Firestore
- **Charts (Lazy-Loaded):** Recharts
- **Exports & Archives:** `jspdf`, `jspdf-autotable`, `jszip`
- **PWA:** `vite-plugin-pwa` (Web App Manifest, 192/512/maskable/Apple touch icons, non-PII Workbox shell caching)

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run local development server (port 3000)
npm run dev

# Type-check and lint
npm run lint

# Validate Firestore security rules
npx eslint firestore.rules

# Build production bundle
npm run build
```

See `DEVELOPMENT_STATUS.md` for the full feature matrix, Release 2–4 roadmap, and known limitations, and `security_spec.md` for the Firestore security rule architecture.
