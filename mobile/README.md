# Hanz Academy — native app (Expo)

A real native app (React Native, Expo SDK 58) for khanz.mn. It reads the same
Supabase project as the website, and imports the website's course, news, price
and translation data straight from `../src` (see `metro.config.js` and
`src/shared.ts`), so the two never drift apart.

## Run

```
cd mobile
npm install
npx expo start          # scan the QR code with Expo Go, or press a / i
npm run web             # quick look in a browser
```

`mobile/.env.local` needs `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_ANON_KEY` (same values as the website's `VITE_` ones).

## Build for the stores

```
npx eas-cli@latest build --platform android   # .aab for Google Play
npx eas-cli@latest build --platform ios       # needs an Apple developer account
```

## Why it is fast

- UI is native: system tab bar (Liquid Glass on iOS), native stack and sheets,
  animations on the UI thread (Reanimated).
- Screens paint at once from built-in data or the last download on disk;
  fresh content loads behind them (`src/lib/content.tsx`).
- Images are cached on disk (`expo-image`).
