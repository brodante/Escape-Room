# ESCAPE PROTOCOL

**Think Together. Escape Together.** Created by [Brodante](https://github.com/brodante).

![Escape Protocol menu](docs/menu.jpg)

A desktop, first-person cooperative escape game. Three.js procedural rooms, Next.js, TypeScript, PostgreSQL via Drizzle, and optional same-origin WebSockets. No API keys or account required. Solo progress stays in this browser; private rooms checkpoint on the server.

## Install and run

Use Node.js 22 or 24, npm, and a PostgreSQL database. From the extracted project:

```sh
npm ci
cp .env.example .env
# Set DATABASE_URL in .env to your own database connection string.
npx drizzle-kit push
npm run dev
```

Open http://localhost:3000. If using a local PostgreSQL installation where your user can create databases, create one first with `createdb escape_protocol`. Use an empty, dedicated database. The server needs DATABASE_URL even for the health check. The solo game itself does not make room requests. No service worker or guaranteed offline reload.

For production, stop development, run `npm run build`, then **`node server.mjs`** for WebSockets. `npm start` serves Next.js with the HTTP room fallback. `node server.mjs --dev` runs the custom server in development. See [deployment](DEPLOYMENT.md).

## Playing

Choose Single Player → a location → difficulty → Start game → Click to enter. All eight campaigns have connected generated stages: Hospital 7, Office 6, Laboratory 8, Gaming Café 6, Hotel 7, School 7, Prison 8 and Subway 6. Hospital opens with a custom patient identification, mirror, power, monitor, film and evacuation investigation. Later rooms remix spatial layouts, clues, and puzzle families. They are not 55 bespoke sets. Easy has six challenges per stage. Higher modes add reserve, echo, and phase relays at the exit, reaching nine on Nightmare. Inspecting the exit again after each relay accesses the next one. When unlocked, walk THROUGH the door; this moves the entire party. Continue restores the checkpoint, not exact camera position.

| Input | Action |
| --- | --- |
| WASD / mouse | Walk / look (arrow keys also look) |
| Left Shift / left Ctrl or C / Space | Sprint / crouch / jump |
| E / left or right click | Use or inspect the object at the crosshair |
| F | Flashlight |
| Tab / J | Team inventory / journal and notes |
| T / middle button | Multiplayer chat / name the targeted object in chat |
| Escape | Release pointer, menu, save, hint or settings |
| Drag / scroll | Rotate / zoom document in inspection |

Read both sides of the room. Some evidence is on top of furniture, behind a moving drawer or near the floor. Crouch to see low surfaces. Important tools apply automatically. Discovered evidence stays in the journal. Pulse puzzles always have a visual transcription. The host can request progressive hints; an optional reveal requires confirmation. Hint timing counts active game time; opening a solo pause menu stops the clock.

## Invite friends

Create Room → location → configure the name, password if wanted, capacity (1–12), late joining, collision and hints. Send the code or copy Invite link. Friends use another computer or browser profile. Each profile stores its own identity, so tabs sharing local storage are not separate players. The host starts and may lock the room, remove players, transfer control or return to lobby. Ready is advisory. Use Continue or the same code and browser to rejoin. Sharing a localhost URL only works on the same computer; provide a reachable host instead. Passwords are never put in invite links.

## Structure and tests

- `src/game/data.ts`: campaigns, level labels, theme records and interaction coordinates. To add a location, extend the campaign arrays and matching theme entries in level order. Update the server's valid index range, thumbnail sheet and palette.
- `src/game/engine.ts`: seeded generation, dependency checks, rewards, hints and action validation. Register puzzle panels in `build`, give each an answer and prerequisite IDs, create its evidence and an accessible device. Update `act` for alternative acceptable solutions. Match any new interface with `Inspect.tsx`. Do not send answers in a panel.
- `src/game/world.ts`: geometry, physics and pointer inputs. Keep collider dimensions, hit IDs, server distance anchors and the reachability test consistent. `arcade.ts` implements the courier minigame. `client.ts` covers audio and transport. `src/app/page.tsx` manages UI and sessions.
- `src/app/api/game/route.ts` owns room state. `server.mjs` forwards socket messages to the same API. Checkpoints use `src/db/schema.ts`.

```sh
npm exec tsc -- --noEmit
npx tsx tests/engine.ts
node tests/reach.mjs
# With a server running; creates test rooms in its database:
node tests/rooms.mjs
# With node server.mjs running:
SOCKET=1 node tests/rooms.mjs
```

The engine test submits known answers across 20 seeds per mode and campaign; it checks transitions, not human deductions. The reachability audit builds real Three geometry with stubbed drawing and samples rays from connected walkable positions; it is not a browser playthrough. The integration test exercises two identities and checks capacity with a third.

## Troubleshooting and scope

Use a desktop browser with WebGL 2 and hardware acceleration. If an embedded preview denies pointer lock, open its URL directly; use arrow keys as fallback. If rendering is slow, lower graphics quality before starting. Sound starts after interaction. Clipboard and fullscreen may require HTTPS and permission. For room errors check PostgreSQL connectivity, schema, and the server host. Do not clear site storage if you intend to resume. Local checkpoints contain solo solutions; multiplayer only sends discovered records and inspected challenges. Rooms use a single Node process. Movement is client-reported with bounds and interaction range checks, not cheat-proof physics. Cooperative drafts are local until submitted; successful puzzle results, not every dial movement, replicate. No public matchmaking, voice, arbitrary item carrying, custom key mapping, or fully bespoke story scenes. Difficulty and party scaling are limited; no simultaneous-action requirement. The menu uses animated artwork, rooms use geometric models and synthesized audio.

See [credits](CREDITS.md). © 2026 Brodante.
