# Bannu Hotel Stay System

**Tagline:** *Find a place. Know the price. Enjoy your stay.*

Bannu Hotel Stay System is a full-stack bilingual (English & اردو with full RTL layout support) hotel discovery, dining guide, and request-based reservation platform built for visitors travelling to Bannu, Khyber Pakhtunkhwa, Pakistan.

## Architecture & Security

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, Leaflet Maps.
- **Backend (`server.ts`):** Node.js + Express server on port `3000` (mounting Vite in dev and serving `dist/` in production) providing REST endpoints:
  - `GET /api/health` — System health and capability metadata
  - `GET /api/hotels/areas` — Official Bannu hotel locality guide
  - `GET /api/bannu/guide` — Stay zones, seasonal travel guidance, culinary specialties, and FAQs
  - `POST /api/bookings/validate` — Server-side booking quote, capacity, and phone validation
  - `POST /api/contact/inquiry` — Contact inquiry submission with ticket reference (`INQ-...`)
- **Database & Auth:** Firebase Authentication + Cloud Firestore (`firebase-applet-config.json`).
- **Image Storage:** Firebase Storage (`storage.rules`) with 5 MB image caps and MIME validation.
- **Role-Based Access Control:**
  - **Customer / Visitor:** Browse published hotels, save favorites (`/hotels?saved=true`), filter/search, compare up to 3 hotels, submit booking requests, print vouchers, cancel eligible bookings, submit verified-stay reviews after completed stays, and manage profile/notifications.
  - **Hotel Owner / Manager:** Apply via `/owner/apply`. Once approved and assigned by an Administrator, manage hotel profile, gallery photos, rooms, PKR nightly rates, daily inventory, food menu items, facilities, and confirm/reject/complete booking requests using atomic Firestore transactions (`runTransaction`).
  - **Administrator:** Full control over hotels (unlimited additions, publish/unpublish, verify, suspend, archive, delete), owner applications, user roles, bookings, reviews moderation, CSV reports, activity logs, backend health checks, platform settings, and 1-click Demo Data seeding/clearing.

## Enabling Additional Auth Providers (Email/Password)

Google Sign-In works immediately out of the box. If you also want Email/Password login and registration enabled on your Firebase project:

1. Open the [Firebase Console](https://console.firebase.google.com/) and select your project (`quadratic-garage-slcf1`).
2. Navigate to **Authentication -> Sign-in method**.
3. Click **Add new provider -> Email/Password**, enable it, and save.

## Windows 10 & VS Code Local Setup (PowerShell)

```powershell
# 1. Verify Node.js (v20+ recommended) and npm are installed
node -v
npm -v

# 2. Install project dependencies
npm install

# 3. Start the Express + Vite development server (port 3000)
npm run dev

# 4. Run TypeScript check, build frontend & backend bundle, and start production server
npm run lint
npm run build
npm start
```

## Deploying Firestore Rules, Indexes & Storage Rules

```powershell
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules,firestore:indexes,storage
```

## Security & Testing Verification

- ESLint security rules check: `npx eslint firestore.rules`
- Adversarial payload specification: see `security_spec.md` and `firestore.rules.test.ts` for the 12 Dirty Dozen tests verifying strict PII isolation, anti-role-escalation, atomic inventory updates, and verified-stay review constraints.
- Note: Please review `firestore.rules` and `storage.rules` in the Firebase Console before sharing broadly in production.
