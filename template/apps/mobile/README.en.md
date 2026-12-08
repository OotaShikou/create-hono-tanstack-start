# Mobile app (Expo)

An app that uses the same `@app/rpc` hooks and `@app/i18n` text as the web app. It offers the same sign-in as the web app (email address and password; Google and GitHub only when their settings are added to the server), and a signed-in user can add and delete their own notes.

## Run the app

With the server (`pnpm dev`) still running, run `pnpm dev:mobile` in another terminal. Scan the QR code that appears with Expo Go (for the iOS simulator, press `i`).

## Server URL

Set it with `EXPO_PUBLIC_API_URL`. The default is `http://localhost:` followed by the server's port number (`API_PORT` in `apps/api/src/limits.ts`; 8787 by default).

- iOS simulator: the default works as is (it also follows a change to `API_PORT`)
- Android emulator: use `10.0.2.2` instead of `localhost` (for example, `http://10.0.2.2:8787`)
- Physical device: the PC's IP address (for example, `http://192.168.1.10:8787`)

To change it, create `apps/mobile/.env` and write one line such as `EXPO_PUBLIC_API_URL=http://192.168.1.10:8787` (`.env` is not tracked by git). Make the 8787 in the example match the number in `API_PORT`.

## How sign-in works

- The server uses better-auth's official Expo integration (`@better-auth/expo`), and the app uses `expoClient` in `lib/auth-client.ts`
- The sign-in cookie is stored in the phone's secure storage (SecureStore). Even if you close and reopen the app, you stay signed in. Signing out removes it
- When the app calls the API, `configureRpc` in `App.tsx` attaches the cookie from the secure storage to the `Cookie` header (`credentials: 'omit'`; with `include`, it would clash with the cookie attached by hand)
- `App.tsx` switches the screens. There are four: checking the sign-in status; signed out (the sign-in screen); signed in (the notes screen); and the sign-in check failed while talking to the server (a retry button)
- `clearRpcCache()`, which discards the fetched data when the user is signed out, is called in `useLayoutEffect`. With `useEffect`, it would discard the fetch that the sign-in screen started in the same render, after that fetch had already begun, and the screen would stay on "Loading…"

## scheme

The `scheme` in `app.json` and `MOBILE_ORIGIN` in `apps/api/src/origins.ts` (which the server trusts) have the same value (the project name). When you change the name, fix both.

A local server (`localhost`) also trusts Expo Go's `exp://`. A deployed server trusts only the app's scheme.

## Sign in with Google and GitHub

The app uses the same OAuth Apps as the web app (the "Sign in with Google" and "Sign in with GitHub" parts of `README.md`). The app goes to the sign-in page in the system browser, and the server sends you back to the app's scheme (`exp://` in Expo Go). If the phone cannot reach the server's URL, it cannot return.

## Not verified

- The actual round trip with Google and GitHub (signing in with each provider in the phone's browser, then returning to the app). Only the step where the server returns the authorization URL has been verified
- Android
- Physical devices
- Built apps rather than Expo Go (development builds and production)
