# AnnaShare

**Surplus food, shared before it spoils.**

Hostels, function halls and restaurants post safe leftover food. Verified
NGOs nearby claim it and collect it before the pickup deadline — one claim
per post, enforced atomically by a Firestore transaction.

## Architecture

```
┌─────────────────────┐         HTTPS + ID token          ┌──────────────────────┐
│   React client      │ ─────────────────────────────────▶│   Express API        │
│   (Vite + TS +      │   REST /api/*                     │   (Node + TS)        │
│    Tailwind +       │ ◀─────────────────────────────────│   Render             │
│    Leaflet maps)    │                                   │                      │
│   Vercel            │                                   │  • Zod validation    │
│                     │   Socket.IO (token auth)          │  • Role/owner checks │
│                     │ ◀────────────────────────────────▶│  • Firestore txns    │
│                     │   post:update events              │  • Pickup-code lock  │
└─────────┬───────────┘                                   └──────────┬───────────┘
          │                                                          │
          │ Firebase Auth (email + Google)                           │ Admin SDK only
          ▼                                                          ▼
┌─────────────────────┐                                   ┌──────────────────────┐
│  Firebase Auth      │                                   │  Cloud Firestore     │
│  (Spark — free)     │                                   │  (Spark — free)      │
└─────────────────────┘                                   │  profiles            │
                                                          │  ngo_verifications   │
                                                          │  food_posts          │
Cloudinary (free) ◀── photo upload via backend only ──────│  claims              │
res.cloudinary.com                                        │  status_history      │
                                                          │  pickup_attempts     │
                                                          └──────────────────────┘
```

**Trust boundaries:** the browser only ever holds the *public* Firebase web
config and a short-lived ID token. Firestore security rules deny **all**
direct client access — every read/write goes through the API, which
verifies the token, checks role + ownership, and shapes responses so exact
addresses, phone numbers and pickup codes are only visible to authorised
users. The Cloudinary secret and Firebase service-account key exist only
in Render environment variables.

## Tech stack

| Layer    | Tech                                                        |
|----------|-------------------------------------------------------------|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS 4, React Router    |
| Backend  | Node.js, Express, TypeScript, Zod, Socket.IO, Firebase Admin |
| Database | Cloud Firestore (Spark plan) + security rules (deny-all)    |
| Auth     | Firebase Authentication — email/password + Google           |
| Photos   | Cloudinary free tier — uploaded only via the backend        |
| Maps     | Leaflet + OpenStreetMap tiles (with attribution)            |
| Tests    | Vitest + Supertest + Firebase Emulator                      |
| CI       | GitHub Actions                                              |
| Hosting  | Vercel (client) · Render (API)                              |

## Project structure

```
client/                  React app
  src/pages/             Home, Login, SignUp, Dashboard, NewPost,
                         PostDetail, History, Available, MyClaims,
                         NgoVerify, AdminNgOs, AdminPosts, AdminImpact
  src/components/        Layout, PostCard, PostsMap, LocationPicker
  src/lib/               firebase.ts, api.ts, socket.ts, format.ts
  src/auth/              AuthContext (login state + profile)
server/                  Express API
  src/routes/            me, ngo, posts, claims, admin
  src/middleware/auth.ts verifyIdToken + role guards
  src/firebase.ts        Admin SDK init (only file with credentials)
  src/cloudinary.ts      Photo upload/delete
  src/events.ts          Route → Socket.IO event bus
  tests/                 unit/ + api.test.ts (emulator)
supabase/                (removed — migrated to Firebase)
docs/data-model.md       Firestore collections & consistency design
firebase.json            Emulator + rules config
firestore.rules          Deny-all client access
firestore.indexes.json   Composite indexes
```

## Roles & rules

- **Donor** — create/edit/cancel own posts, upload photo, enter pickup code.
- **NGO** — submit verification; after admin approval, browse/claim posts,
  see exact address + phone + pickup code for own claims, mark collected,
  release or reject (unsafe food).
- **Admin** — approve/reject NGOs, hide posts, view impact. Set manually in
  Firestore (`profiles/{uid}.role = "admin"`) — users can **never**
  self-assign admin; the API rejects it.

## Status flow

`available → claimed → collected`, plus `cancelled` and `expired`.
Expiry is lazy: any read/claim checks the deadline, so expired posts can
never be claimed even with no background job.

## Setup (local development)

### 1. Firebase project
1. [console.firebase.google.com](https://console.firebase.google.com) → **Add project** → name it `annashare` → continue on the **Spark** (free) plan.
2. **Build → Authentication → Get started** → enable **Email/Password** and **Google**.
3. **Build → Firestore Database → Create database** → production mode, pick a region.
4. **Project settings → Your apps → Web app** → register app → copy the config values.
5. **Project settings → Service accounts → Generate new private key** → keep the JSON safe.
6. Deploy rules + indexes from this repo root:
   ```bash
   npm i -g firebase-tools
   firebase login
   firebase use annashare   # or edit .firebaserc
   firebase deploy --only firestore
   ```

### 2. Cloudinary
1. [cloudinary.com](https://cloudinary.com) → sign up free → Dashboard.
2. Copy **Cloud name**, **API Key**, **API Secret**.
3. Ensure the API key's role allows uploads (Settings → Security → API Keys).

### 3. Fill in env files
- `server/.env` — `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`,
  `FIREBASE_PRIVATE_KEY` (from the service-account JSON),
  `CLOUDINARY_*`, `CLIENT_ORIGIN`, `PORT`
- `client/.env` — `VITE_FIREBASE_*` (web config), `VITE_API_URL`
- See `.env.example` for the full list. **Never commit `.env`.**

### 4. Run
```bash
npm install
npm run dev:server   # http://localhost:4000
npm run dev:client   # http://localhost:5173
```

### 5. First admin
Sign up normally, then in Firebase console → Firestore → `profiles/{your-uid}`
set `role` to `"admin"`.

## Tests

```bash
# Unit tests (no emulator needed)
npm test -w server
npm test -w client

# Full API suite — spins up the Firestore emulator automatically
cd server && npm run test:emu
```

The emulator suite proves: **double-claim race → exactly one winner (409)**,
expired posts can't be claimed (410), unapproved NGOs blocked (403),
unauthenticated requests rejected (401), role escalation impossible (400),
pickup-code lockout after 5 wrong tries (429), and address/phone/code
privacy per viewer.

## Deployment

### Vercel (frontend) — click by click
1. Push this repo to GitHub.
2. [vercel.com](https://vercel.com) → **Add New → Project** → import the repo.
3. Set **Root Directory** = `client`.
4. Framework preset: **Vite** (auto-detected). Build: `npm run build`, Output: `dist`.
5. **Environment Variables** → add `VITE_FIREBASE_API_KEY`,
   `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`,
   `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`,
   `VITE_API_URL` = your Render URL (e.g. `https://annashare-api.onrender.com`).
6. Deploy. In Firebase Console → Authentication → Settings → **Authorized
   domains**, add your `*.vercel.app` domain.

### Render (backend) — click by click
1. [render.com](https://render.com) → **New → Web Service** → connect repo.
2. Root directory: `server`. Runtime: **Node**. Build: `npm install && npm run build -w server` (or set root to repo and use `npm run build -w server`).
   Simpler: set **Root Directory** = `server`, Build Command = `npm install && npm run build`, Start Command = `npm start`.
3. Environment variables: all of `server/.env`'s variables
   (`FIREBASE_*`, `CLOUDINARY_*`, `CLIENT_ORIGIN` = your Vercel URL, `PORT` auto-set by Render).
4. Deploy. **Note:** free-tier services sleep after ~15 min idle — the
   first request takes ~30–60 s to wake (the app shows a loading notice).

### CI (GitHub Actions)
`.github/workflows/ci.yml` runs typecheck, unit tests and the emulator
integration suite on every push.

## Security checklist

- [x] Firebase ID token verified on every API request and socket handshake
- [x] Role + ownership enforced server-side on every route
- [x] Firestore rules deny all direct client access
- [x] Exact address/phone/code only to authorised viewers
- [x] Admin role impossible to self-assign
- [x] Atomic claim transaction — double claims impossible
- [x] Pickup-code attempt limiting (5 tries → 15 min) server-side
- [x] Photo type/size limits, rate limiting, Helmet, CORS allow-list
- [x] Secrets only in env vars / Render — never in the frontend or Git
- [x] `.env` gitignored; `.env.example` has empty values only

## Known free-tier limitations

- **Render** free tier sleeps when idle (~1 min cold start).
- **Firebase Spark**: Firestore 1 GiB, Auth 50k MAU — plenty for a student project.
- **Cloudinary free**: ~25 GB storage / 25 credits monthly.
- Firebase Storage was *not* used because it requires a Blaze (billing)
  plan — Cloudinary covers photo uploads instead.
