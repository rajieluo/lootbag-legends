# Recorded voice lines

The current clips were made with ElevenLabs (a designed voice per champion, Creator plan), run through the ElevenLabs Voice Isolator and light denoise, as 64 kbps AAC (.m4a). Replace any file
with your own recording to override it.

Put one audio file per line in this folder. The next deploy embeds them in the game, and any line
without a file keeps the robot (browser speech) voice.

- **Name**: `<name>.mp3` from the table below (Rex also has `rex-close-<n>` lines for his execute), e.g. `lyra-1.mp3`. `.m4a` (phone voice memos) and
  `.wav` work too; MP3 or M4A keep the page small. Upper or lower case both work.
- **Upload**: on GitHub open this `voice/` folder, choose **Add file → Upload files**, drop the files
  in, and commit to a branch (or to main to go live after the deploy).
- **Keep clips short and trimmed**, about 1–2 seconds, with no silence at the start.
- **Changing a line's words**: edit `src/data/voiceLines.ts`. The file name follows the line's
  position, so `lyra-1` is always Lyra's first line, whatever it says.
- **Back to the robot voice**: set `VOICE_MODE` to `'robot'` in `src/data/voiceLines.ts`. To compare
  without a code change, open the game with `?voice=robot` or `?voice=recorded` in the URL.

A test fails if a file here doesn't match a name below, so a typo shows up in CI.

| File name | Line |
| --- | --- |
| `brakka-1` | YOU NOT GOING ANYWHERE |
| `brakka-2` | STEEL BITE BACK! |
| `brakka-3` | YOU CHASE ME NOW! |
| `brakka-4` | BRAKKA STAND! |
| `lyra-1` | Make a wish! |
| `lyra-2` | Count them as they fall! |
| `lyra-3` | Your stars have burned out! |
| `lyra-4` | You can't outrun the sky! |
| `pebble-1` | Feel the earth quake! |
| `pebble-2` | Down you go! |
| `pebble-3` | Bigger. Stronger. ROCK! |
| `pebble-4` | Mountains don't move. I do. |
| `wren-1` | Bullseye! |
| `wren-2` | Arrows fly! |
| `wren-3` | All bark AND bite! |
| `wren-4` | Catch! |
| `kesh-1` | Into the veil. |
| `kesh-2` | Don't blink. |
| `kesh-3` | From the shadows. |
| `kesh-4` | Time's up. |
| `varro-1` (Varrie) | Return, my blades! |
| `varro-2` (Varrie) | Pick a favorite! |
| `varro-3` (Varrie) | A thousand cuts! |
| `varro-4` (Varrie) | No blade left behind! |
| `hektor-1` | Doom from above! |
| `hektor-2` | Bow before Doom! |
| `hektor-3` | Defy no longer! |
| `hektor-4` | Bask in my brilliance! |
| `searra-1` | Join the inferno! |
| `searra-2` | Only ashes will remain. |
| `searra-3` | Face the flames! |
| `searra-4` | Welcome to my world! |
| `rex-1` | Would that help, by chance? |
| `rex-2` | All strings attached! |
| `rex-3` | Try before you die! |
| `rex-4` | Limited time only! |
| `rex-close-1` | I'm just circling back. (when the mark executes) |
| `rex-close-2` | But wait, there was more! |
| `rex-close-3` | You're overdraft! |
| `rex-close-4` | Pleasure doing business. |
| `burdock-1` | The garden wakes! |
| `burdock-2` | Rise and shine, little ones! |
| `burdock-3` | Let it grow, let it grow! |
| `burdock-4` | We bloom together! |
| `fizzwick-1` | Light it up! |
| `fizzwick-2` | I'm gonna blow! |
| `fizzwick-3` | Again. Again! |
| `fizzwick-4` | Tick tick boom! |
| `doom-1` | I. Am. Doom. (Hektor, Doom event) |
