# Music

Made with ElevenLabs Music (Creator plan, commercial use). The files are in `public/music/`. `src/audio/music.ts` fetches a track the first time its
screen opens; these files are not embedded in the page.

| File | Track | Plays on |
| --- | --- | --- |
| `menu.m4a` | Road of Legends | main menu and the screens around it |
| `bag-early.m4a` | Room for One More | bag (shop) screen and recipes, rounds 1 to 7 |
| `bag-late.m4a` | Fiddler's Pockets | bag (shop) screen and recipes, from round 8 |
| `fight-1.m4a` | Last Stool Standing | fights in rounds 1 to 5, until fatigue starts (30 s) |
| `fight-2.m4a` | Blades Drawn | the same, rounds 6 to 10 |
| `fight-3.m4a` | The Duel | the same, from round 11 |
| `fatigue-1.m4a`, `fatigue-2.m4a` | Last Jig Standing, Clash of Champions | the rest of the fight once fatigue starts, in turn |
| `victory.m4a` | Drinks on the House | results of a won run, once (after Doom's or Searra's fight if one arrives) |
| `lost.m4a` | Another Round | results of a lost run, once |
| `round-won.m4a`, `round-lost.m4a` | Round won, Round lost | once, on a fight's result |

`bag-late.m4a` is the whole song: its opening strum lands where the recording's final chord would, in time.
Twenty flute notes between 0:32 and 0:47 are retuned by up to half a semitone; the rest is the original recording.

`menu.m4a` loops every 20 bars at 100 BPM (48 s). The song itself stops a bar short of a full phrase, so its last two bars
were written by ElevenLabs (inpainting) and wind the band down. The melody then closes on the home note, D, which a
trumpet holds over the opening bars as they come round again (Roger). The first time through has no trumpet: the file is
the 48 s song, then its first 7.2 s (`intro` in `TRACKS`) with the trumpet, and the loop runs from 7.2 s to the end.

Each looping file is 0.2 s of the loop's end, the loop itself, then 0.3 s of its start. When you replace one, keep that
padding and set the exact loop length in `TRACKS`. Level: -16 LUFS, 96 kbps AAC.
