# DuoVibe — Best Friends & Couples Games + Unlimited Questions

A sleek **Deep Velvet & Rose-Gold** Android-ready app built with **React + Vite + Tailwind CSS + Framer Motion + Supabase + Capacitor**.

## Features Included
- **Email & Google Sign-In** (powered by Supabase Auth with strict email validation + instant local Demo Mode when keys aren't set yet)
- **Profile Onboarding** (Name, Gender, Relationship Vibe, Avatar Emoji)
- **6 Live Multiplayer & Pass-and-Play Games**:
  1. **Guess My Vibe** — Answer simultaneously AND guess what your bestie/partner picked
  2. **This or That (Sync)** — Fast swipe-left / swipe-right instant match showdown
  3. **Who's More Likely?** — Vote simultaneously and reveal together
  4. **Would You Rather** — Playful & spicy dilemmas answered at the same time
  5. **Rate It (1–10)** — Rate something and guess your partner's score
  6. **Truth or Dare** — Interactive card deck for best friends & couples
- **Invite Code Rooms** — Create a room, share the 6-character code, join from another phone, play simultaneously in real time, and continue your session anytime
- **Unlimited Questions Dashboard** — Dedicated decks for **Female Best Friend**, **Male Best Friend**, **Couples**, and **Late Night Deep** with:
  - Smooth **swipe left / swipe right** card gestures
  - Curated questions + **Infinite Smart Generator** (never runs out!)
  - Custom questions & Saved Favorites
- **Native Phone Back Button Support** — Handles Android hardware back button & swipe-back gestures smoothly via Capacitor `@capacitor/app` + Browser History API (closes sheets → exits game → returns to Home → double-back to exit).

## Quick Setup (Local Preview)
```bash
pnpm install
pnpm dev
```

## Connect Real Supabase (Email, Google Login & Live 2-Phone Sync)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the contents of `supabase/schema.sql`, and click **Run**.
3. Go to **Authentication → Providers**:
   - **Email**: enabled by default (you can toggle email confirmation as preferred).
   - **Google**: enable it and add your Google Cloud OAuth Client ID & Secret.
4. Go to **Project Settings → API** and copy your `Project URL` and `anon public` key into a `.env` file:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
   ```

## Build the Android APK Automatically (GitHub Actions)
1. Push this `duovibe` folder to a GitHub repository.
2. *(Optional)* Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Settings → Secrets and variables → Actions**.
3. Go to the **Actions** tab — `Build DuoVibe Android APK` runs automatically and uploads **`DuoVibe-debug-apk`** ready to download and install on your Android phone!
