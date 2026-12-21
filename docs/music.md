# Music

Made with ElevenLabs Music (Creator plan, commercial use). The files are in `public/music/`. `src/audio/music.ts` fetches a track the first time its
screen opens; these files are not embedded in the page.

| File | Track | Plays on |
| --- | --- | --- |
| `menu.m4a` | Road of Legends | main menu and the screens around it |
| `bag.m4a` | Fiddler's Pockets | bag (shop) screen and recipes |

Each file is 0.2 s of the loop's end, the loop itself, then 0.3 s of its start. When you replace one, keep that
padding and set the exact loop length in `TRACKS`. Level: -16 LUFS, 96 kbps AAC.
