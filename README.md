# Drovery Mobile

> Consumer drone-delivery mobile app (React Native + Expo Router) for requesting package flights, real-time tracking, and delivery workflow management.

Drovery Mobile is the customer-facing app of the Drovery platform: request a drone delivery, watch the drone fly your package to its destination in real time, and hand it over with a six-digit code. Built with Expo SDK 58 and `expo-router`, it talks to the Drovery backend over REST + WebSocket.

### Part of the Drovery system

Drovery is a portfolio/demo of an autonomous drone-delivery platform (personal project by Sena Fathoni), split across three repos:

- **[Drovery_Backend](https://github.com/senafathoni2998/Drovery-Backend)** — NestJS + Prisma + Postgres + Redis/BullMQ API; the brain that runs the drone simulation.
- **Drovery_Mobile** (this repo) — Expo / React Native customer app.
- **[Drovery_Admin](https://github.com/senafathoni2998/Drovery-Admin-Frontend)** — Vite + React + MUI operator/support console.

Live demo: API `https://droverybackend.senafathoni.dev` · Admin `https://droverydashboard.senafathoni.dev`

---

## Features

- **Auth** — login / signup / password reset / email verification, with token refresh and secure token storage (`expo-secure-store`).
- **Ordering** — addresses typed, picked on a map or taken from the last ones, the price before you confirm, now or at a time of your choice. An order is placed once, also when its answer gets lost on the way.
- **Real-time tracking** — live map visualization (`react-native-maps`) driven by a WebSocket location feed.
- **Handoff** — a six-digit code for the receiver, and guided steps with QR codes to load and unload the drone.
- **Proof of delivery** — when, where and to whom, and a photo that the customer can add.
- **Status lifecycle** — `SCHEDULED → PENDING → CONFIRMED → DRONE_ASSIGNED → PICKUP_IN_PROGRESS → IN_TRANSIT → AWAITING_HANDOFF → DELIVERED`, plus exception states (`RETURNING`, `DELIVERY_FAILED`, `RETURNED_TO_BASE`).
- **Orders** — history and filtering (current / scheduled / completed / canceled).
- **Saved addresses**, **favorites** to order again without the form, and **recurring deliveries**.
- **Payments** — cards through the sheet of Stripe, once there is a key for it. The app never sees a card number.
- **Wallet / credits** — taken off the next delivery, and where refunds go.
- **Promo codes** — validation and application.
- **Referrals** — invite friends and track bonuses.
- **Support** — a live conversation with the people behind it, and a FAQ.
- **Push notifications** with opt-in settings.
- **Profile** — name, phone number, address and bio.
- **Home** — what is on its way, what is planned, and what arrived last.

## Tech stack

| Area | Library / version |
| --- | --- |
| Runtime | Expo SDK 58, React Native 0.88.1, React 19.3.0 |
| Routing | expo-router 58.0.33 |
| Language | TypeScript 6.0.3 |
| Maps | react-native-maps 1.29.11 |
| Payments | @stripe/stripe-react-native 0.81.0 |
| QR | react-native-qrcode-svg 6.3.56 |
| Animation | react-native-reanimated 4.7.1 |
| Forms | react-hook-form 7.92.0 |
| Storage | expo-secure-store |
| Testing | Jest 30.5.2 (jest-expo), @testing-library/react-native 14.1.0 |

## Quick start

### Prerequisites

- Node.js 22 and npm 10+
- The **Expo Go** app (iOS/Android) or an Android/iOS emulator
- Expo CLI (global, or just use `npx expo@latest`)
- A Drovery backend reachable at your configured `EXPO_PUBLIC_API_URL` (see the backend README for setup)

### Install & configure

```bash
npm install
cp .env.example .env
```

Edit `.env` (only `EXPO_PUBLIC_*` vars are inlined into the bundle):

- **`EXPO_PUBLIC_API_URL`** — backend base URL including the `/api/v1` prefix. This is **bundle-time-inlined**, so restart Expo after changing it. Pick the value for your target:
  - iOS simulator: `http://localhost:3000/api/v1`
  - Android emulator: `http://10.0.2.2:3000/api/v1`
  - Physical device (Expo Go): `http://<your-LAN-IP>:3000/api/v1`
  - Hosted demo: `https://droverybackend.senafathoni.dev/api/v1`
- **`EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY`** — optional `pk_test_...` to take cards. Without it the app says that paying by card is not switched on yet.
- **`EXPO_PUBLIC_SUPPORT_EMAIL`** and **`EXPO_PUBLIC_SUPPORT_WHATSAPP`** — how customers reach you, on the help page.

### Run

```bash
# (optional) start the backend in a sibling repo
cd ../Drovery_Backend && npm run start:dev

# then, in this repo:
npm start          # Expo dev server — pick Expo Go, emulator, or web
npm run android    # open in Android emulator
npm run ios        # open in iOS simulator
npm run web        # Expo web build
```

Log in with the seeded demo account **`demo@drovery.com` / `demo123`** (shared across mobile, admin, and backend).

## Configuration

| Variable | Description | Default |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | Backend base URL incl. `/api/v1`. Varies by platform (see Quick start). | The hosted API in a release build. In development a LAN address in `config/env.ts`, so set your own. |
| `EXPO_PUBLIC_API_TIMEOUT` | HTTP request timeout in milliseconds. | `10000` |
| `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Optional `pk_test_...`; takes cards (requires a dev build). | _(empty)_ |
| `EXPO_PUBLIC_SUPPORT_EMAIL` | The address on the help page. | `support@drovery.com` |
| `EXPO_PUBLIC_SUPPORT_WHATSAPP` | Like `+62 812 …`. Without it WhatsApp is not offered. | _(empty)_ |
| `GOOGLE_MAPS_API_KEY` | When building the Android app, see [`docs/RELEASE.md`](./docs/RELEASE.md). Without it there is a plain surface where the map would be, and a release stops. | _(empty)_ |
| _(release builds)_ | `.github/workflows/android-release.yml` sets `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_API_TIMEOUT` for you — the local defaults above don't apply to a release `.aab`. | `EXPO_PUBLIC_API_URL=https://droverybackend.senafathoni.dev/api/v1`, `EXPO_PUBLIC_API_TIMEOUT=15000` |

> Only `EXPO_PUBLIC_*`-prefixed variables are visible to React Native at build time. Plain `.env` vars (e.g. `API_URL`) are ignored.

## Project structure

```
app/         Expo Router routes — thin wrappers re-exporting feature screens
             (auth, create/track/confirm/workflow/proof delivery, orders, home,
              notifications, profile, wallet, favorites, recurring, referrals,
              addresses, support, qr-scanner, track-on-map)
features/    Feature-sliced modules (13): auth, delivery, orders, home,
             notifications, profile, wallet, addresses, favorites, recurring,
             referrals, promo, support
services/    Cross-feature utilities
             ├─ api/   apiClient.ts (token refresh + envelope unwrapping),
             │         tokenStorage.ts (expo-secure-store), types.ts (DTOs),
             │         trackingSocket.ts (WebSocket location updates)
             ├─ notifications/  Expo push handlers
             └─ deliveryStatus.ts
contexts/    AuthContext.tsx — global auth state (login/signup/logout/profile)
config/      env.ts — single source of truth for runtime env config
styles/      common.ts — design tokens (colors, spacing, typography)
__tests__/   Jest tests (mirrors features/services/contexts/config)
__mocks__/   Mock implementations for testing
assets/      App icons, splash screen, favicon
.github/     workflows/ci.yml — lint + typecheck + test on every push/PR
             workflows/android-release.yml — builds the signed .aab, optionally
             submits to Play (see docs/RELEASE.md)
             workflows/pages.yml — publishes the legal pages to GitHub Pages
```

## Languages

The app speaks English and Indonesian. It starts in the language of the phone, and the profile
has a choice. The server is told, and writes its messages, notifications and mails in the same one.

- Write a text in English where it is shown, in `t("…")` from `@/i18n`. That text is the key.
- Put the Indonesian one in `i18n/id.ts`. A test fails when one is missing, when one is not used
  any more, or when a screen has a text outside `t`.
- A constant in a module is made once, before the language is known. Give it a getter:
  `get title() { return t("Home"); }`.
- Dates and times: `formatWireDate` and `formatWireTime`, or `localeTag()` for `toLocaleString`.
- Another language is another dictionary next to `id.ts`, and a line in `LANGUAGES`.

Only the terms and the privacy policy are in English alone: a translation is for a lawyer.

## Testing

Jest + `@testing-library/react-native` on the `jest-expo` preset (handles React Native transforms). Tests are co-located under `__tests__/`, mirroring `features/`, `services/`, `contexts/`, and `config/`.

```bash
npm test            # run the suite
npm run test:watch  # watch mode
npm run test:coverage
```

## Deployment

Signed Android App Bundles are built by GitHub Actions — `expo prebuild` plus Gradle on
the runner, signed with our own upload key. There is no EAS dependency.

**Actions → Android Release → Run workflow**, or push a `v*` tag.

The `.aab` is always uploaded as a workflow artifact. Submission to Google Play happens
only when `PLAY_SERVICE_ACCOUNT_JSON` is configured. App ID: `com.drovery.mobile`.

Full setup and the Play rollout procedure: **[`docs/RELEASE.md`](./docs/RELEASE.md)**.
Where every credential lives and how to replace it: **[`docs/CREDENTIALS.md`](./docs/CREDENTIALS.md)**.

> **Before any device/release build:** there is no placeholder to edit in `app.json`
> anymore. Follow the Google Maps setup in [`docs/RELEASE.md`](./docs/RELEASE.md) if
> you want live map rendering — otherwise there is a plain surface where the map would be.

## Caveats

- **Stripe PaymentSheet** (native card entry) needs a native build (`npx expo run:android`/`run:ios` locally, or the `.aab` from a release build — see [`docs/RELEASE.md`](./docs/RELEASE.md)), not Expo Go.
- Remember: changing `EXPO_PUBLIC_*` values requires restarting the Expo dev server (they are inlined at bundle time).

## Scripts

| Script | Description |
| --- | --- |
| `npm start` | Launch the Expo dev server (Expo Go or emulator) |
| `npm run android` | Start in an Android emulator |
| `npm run ios` | Start in an iOS simulator |
| `npm run web` | Start the Expo web build |
| `npm test` | Run Jest tests |
| `npm run test:watch` | Run Jest in watch mode |
| `npm run test:coverage` | Generate a coverage report |
| `npm run lint` | Run ESLint over the whole repository, without any warning |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run assets` | Regenerate every Drovery brand asset from `scripts/generate-assets.py` |
| `npm run legal:build` | Render the Terms/Privacy pages to `site/` via `scripts/build-legal-html.mjs` |
