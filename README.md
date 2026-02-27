# gradient

A 2–4 player online board game with triangular tiles. Create a room, share the invite code, and play in real time.

## Setup

1. **Firebase**
   - Create a project at [Firebase Console](https://console.firebase.google.com).
   - Enable **Firestore Database**.
   - In Project settings → General → Your apps, add a web app and copy the config.

2. **Environment**
   - Copy the Firebase config into `.env.local` (the file already exists with placeholders).
   - Fill in: `NEXT_PUBLIC_FIREBASE_API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `APP_ID`.

3. **Firestore rules** (optional for development)
   - In Firestore → Rules, you can start with test mode, then restrict to:
     - `games`: allow read/write for authenticated or app-defined players. (Invite code is a field on each game; join looks up by `inviteCode`.)

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Create a room, get the invite code, and open the game link in another tab or browser to join as a second player.

## Deploy (Vercel)

1. Push the repo and import the project in Vercel.
2. Add the same `NEXT_PUBLIC_FIREBASE_*` environment variables in Vercel project settings.
3. (Optional) To clean up games inactive for 2+ hours when new games are created or started, add `FIREBASE_SERVICE_ACCOUNT_JSON` in Vercel: Firebase Console → Project settings → Service accounts → Generate new private key, then paste the full JSON string as the env value.
4. Deploy.

## How to play

- **Create room**: Enter a nickname and click “Create room”. You get an invite code.
- **Join**: Enter the code and a nickname, then “Join game”.
- **Start**: Once 2–4 players have joined, the host clicks “Start game”.
- **Turn**: Place a tile from your hand next to the board so edge colors match. Rotate the selected tile (↶ / ↷) then click a highlighted slot to place. Take 1 token from each adjacent tile, put 2 on the new tile, then draw one.
- **Pass**: If you have no valid placement, click “Pass” to skip your turn.
- **Win**: When all 32 tiles are placed, the player with the most tokens wins.

Tile images: place PNGs named by tile id (e.g. `A.png`, `F.png`) in `public/tiles/` to use custom art; the app falls back to colored triangles.
