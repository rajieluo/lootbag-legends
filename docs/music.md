# Music

Made with ElevenLabs Music (Creator plan, commercial use). The files are in `public/music/`. `src/audio/music.ts` fetches a track the first time its
screen opens; these files are not embedded in the page.

| File | Track | Plays on |
| --- | --- | --- |
| `menu.m4a` | Road of Legends | main menu and the screens around it |
| `bag-early.m4a` | Room for One More | bag (shop) screen and recipes, rounds 1 to 7 |
| `bag-late.m4a` | Fiddler's Pockets | bag (shop) screen and recipes, from round 8 |
| `fight.m4a` | The Arena Roars | every fight, until it is decided |
| `victory.m4a` | Drinks on the House | results of a won run, once (after Doom's or Searra's fight if one arrives) |
| `round-won.m4a`, `round-lost.m4a` | Round won, Round lost | once, on a fight's result |

`bag-late.m4a` has an `intro`: it plays from the start once, then loops between two spots where the tune repeats itself, so
its first 0.2 s is silence and its last 0.3 s follows on from the start of the loop.

Every other looping file is 0.2 s of the loop's end, the loop itself, then 0.3 s of its start. When you replace one, keep that
padding and set the exact loop length in `TRACKS`. Level: -16 LUFS, 96 kbps AAC.
