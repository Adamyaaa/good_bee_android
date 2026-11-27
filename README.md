# Good Bee Android App (React Native / Expo)

Native mobile companion repository for the Good Bee 100% Natural Skincare platform, built with **React Native (Expo SDK 58)** and connected to the Express `/api/v1/*` backend.

## Stage 1 Scope Included
- **Storefront**: Botanical catalog, concern filtering, keyword search, formulation detail view, reviews, and WhatsApp Concierge deep links.
- **Bag & Stage 1 Checkout (No Payment Gateway)**:
  - **UPI App Intent (`upi://pay`)** + UTR reference submission
  - **Cash / UPI on Delivery (COD)**
  - **WhatsApp Direct Order Confirmation**
- **Multi-Role Portals**: Universal Sign-In (`AuthScreen`) and role-aware portals for `Customer`, `Dealer`, `Promoter`, `Producer`, `Delivery Partner`, `Media Manager`, and `Admin`.

## Environment Setup
Edit `.env` (copied from `.env.example`):
- **Android Emulator**: `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000`
- **Physical Android Phone (same Wi-Fi)**: `EXPO_PUBLIC_API_URL=http://<YOUR_PC_LAN_IP>:5000`
- **Production Backend**: `EXPO_PUBLIC_API_URL=https://your-goodbee-api.onrender.com`

## Running Locally
1. Start the Good Bee backend server in `C:\good_bee\server`:
   ```bash
   npm start
   ```
2. Start Expo in `C:\good_bee_android`:
   ```bash
   npm run android
   ```
   Or scan the QR code with **Expo Go** after running `npm start`.
