# Snakes & Ladders, Discord Activity

## 1. Put it online (needs HTTPS and WebSockets)
Upload this folder to a GitHub repo, then create a Node web service on a host such as Render.
Build command: `npm install`   Start command: `npm start`
Run one instance only (rooms are kept in memory). Free hosts may sleep when idle, so the first load can be slow.

## 2. Set up Discord (discord.com/developers/applications)
1. New Application.
2. Activities > Settings: enable Activities.
3. Activities > URL Mappings: prefix `/`, target your host, without https:// (e.g. my-game.onrender.com).
4. Installation: tick Guild Install and User Install, then install the app.
5. To let friends play an unverified Activity, add them as App Testers (or to your developer team).
   It only runs in servers with fewer than 25 members.

## 3. Play
Join a voice channel, open the Activities (rocket) button and pick your app. Friends press Join.
The first person in is the host and presses Start (2 to 4 players).

## Test without Discord
`npm install && npm start`, then open http://localhost:3000 in two tabs.

The game code is in `public/game.js` (Discord blocks inline scripts).
`public/sdk.js` is built from client.js with: npx esbuild client.js --bundle --minify --outfile=public/sdk.js
