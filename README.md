# Good Bee Android App (React Native / Expo)

Native mobile companion repository for the Good Bee 100% Natural Skincare platform, built with **React Native (Expo)** and synced with the deployed Good Bee Express + PostgreSQL backend (`/api/v1/*`) shared with the web storefront.

## Synced Cloud Architecture (Website + Android App)
- **No standalone/local-only server required:** Defaults to the deployed cloud API (`https://goodbee-api.onrender.com`, overridable via `EXPO_PUBLIC_API_URL`) with automatic free-tier cold-start retry (`502`/`503`/`504`).
- **Shared PostgreSQL Database:** Users, RBAC roles, products, inventory, reviews, orders, dealer wholesale orders, producer submissions, and delivery status stay synchronized across the website (`good_bee`) and Android APK (`good_bee_android`).
- **Dynamic Store Config & Media:** Loads live WhatsApp Concierge and UPI VPA settings from `/api/v1/config/public`, and resolves server-hosted `/images_ref/*` and `/assets/*` images dynamically when added from Admin/Media portals.

## Building an Installable APK (EAS Build)
`eas.json` is preconfigured with a `preview` profile that outputs an installable `.apk`:
```bash
npx eas-cli@latest build --platform android --profile preview
```
Update `EXPO_PUBLIC_API_URL` in `eas.json` (and `.env` for local runs) if your Render service URL differs from `https://goodbee-api.onrender.com`.

## Local Development Overrides
Create `.env` from `.env.example` only if testing against a local server:
- **Android Emulator**: `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000`
- **Physical Android Phone (same Wi-Fi)**: `EXPO_PUBLIC_API_URL=http://<YOUR_PC_LAN_IP>:5000`
- **Production Cloud Backend**: `EXPO_PUBLIC_API_URL=https://goodbee-api.onrender.com`
