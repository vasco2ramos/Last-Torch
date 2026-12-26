# Last Torch

A dungeon party game for 4 to 8 people, in English, Portuguese, Spanish and Italian. One big screen, a phone each. You climb a mountain to kill a dragon, and someone in the party secretly serves it.

## Play

| Page | What it's for |
| --- | --- |
| `/host` | The TV or laptop everyone watches. Shows the room code and QR. |
| `/play` | Each phone. |
| `/lab` | Test alone: the TV and every phone on one page, with bots. No server needed. |

Empty seats can be filled with bots from the host's lobby. During a game, the host can click a player to let a bot take over. That player gets the seat back with their next tap.

## Run it

```sh
npm install
npm run dev      # http://localhost:3000/lab works right away
npm test         # rules, secrecy, server and translation tests
npm run sim      # thousands of bot games, for balance
npm run lab      # dist/lab.html, the lab as a single file
```

To play online locally without Supabase, run `npm run fn:dev` and start Next with `NEXT_PUBLIC_FUNCTION_URL=http://localhost:8787`.

## How it's built

- `src/engine`: the rules, as pure functions. `config.ts` holds every number. `view.ts` decides what each device may see. `bots.ts` plays empty seats.
- `src/art`: the pixel art, drawn in code into a 320x180 buffer.
- `src/art/marks.ts`: the carved marks used as clues. Add them in look-alike pairs.
- `src/ui/music.ts`: the music, as note lists played live. No audio files.
- `src/i18n`: all text.
- `src/ui`: TV, phone, lab and home screens.
- `server`: the online game function, bundled into `supabase/functions/game`. It holds the state, runs the rules and returns one private view per device.
- `supabase/migrations`: one table that only the server function can read.

Browsers never read the database. Realtime carries only a version number, and each device then asks for its own view.

## How clues work

Each door has a carved mark. Every player sees one mark on one door, and knows what a different mark means. No player's two pieces fit together, and marks mean something new at every stop, so the party has to describe them out loud. The mark's colour means nothing. One mark somebody holds (two with 6+ players) is a look-alike that isn't on any door.

There are 4 doors, or 3 when fewer than 4 players are alive. After the vote, the TV counts it one hero at a time, then walks the party to the door before it opens. Those scenes are timed by `src/engine/pace.ts`; thinking time is in `src/engine/config.ts`, and the host's relaxed pace doubles it.

Everyone starts with 5 gold. A shop opens before the first floor and before every boss; purchases are private. Items and prices are in `CFG.items`.

The narrator's clips are in `public/voice`, made by `scripts/voice` (see its README for voices and licences).

Each character has an everyday ability and one fight power per floor, for a monster room or a boss round.

## Changing the rules

The lab and the server share `src/engine`. After a change, redeploy the function too, or online games keep the old rules:

```sh
npm run fn:deploy
```

The function checks its own room tokens, so JWT verification is off in `supabase/config.toml`.
