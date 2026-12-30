# Recorded voice lines

The current clips were made with ElevenLabs (a designed voice per champion, Creator plan), run through the ElevenLabs Voice Isolator and light denoise, as 64 kbps AAC (.m4a). Replace any file
with your own recording to override it.

Put one audio file per line in this folder. The next deploy embeds them in the game, and any line
without a file keeps the robot (browser speech) voice.

- **Name**: `<name>.mp3` from the tables below (Rex also has `rex-close-<n>` lines for his execute), e.g. `lyra-1.mp3`. `.m4a` (phone voice memos) and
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
| `wren-3` | Try dodging these! |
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
| `hektor-3` | I. Am. Doom. (plays `doom-1`; needs no file of its own) |
| `hektor-4` | Bask in my brilliance! |
| `searra-1` | Join the inferno! |
| `searra-2` | Only ashes will remain. |
| `searra-3` | Face the flames! |
| `searra-4` | Welcome to my world! |
| `rex-1` | Can I interest you in this? |
| `rex-2` | All strings attached! |
| `rex-3` | Try before you die! |
| `rex-4` | Limited time only! |
| `rex-close-1` | I'm just circling back. (when the mark executes) |
| `rex-close-2` | But wait, there was more! |
| `rex-close-3` | You're overdrawn! |
| `rex-close-4` | Pleasure doing business. |
| `burdock-1` | The garden wakes! |
| `burdock-2` | Rise and shine, little ones! |
| `burdock-3` | Let it grow, let it grow! |
| `burdock-4` | We bloom together! |
| `fizzwick-1` | Light it up! |
| `fizzwick-2` | I'm gonna blow! |
| `fizzwick-3` | Again. Again! |
| `fizzwick-4` | Tick tick boom! |
| `tilly-1` | Bolt, play dead! |
| `tilly-2` | I can fix him! |
| `tilly-3` | He's meant to do that! |
| `tilly-4` | Now, Bolt! |
| `sage-1` (Jinhou) | One of me wasn't enough! |
| `sage-2` (Jinhou) | Which one's the real me? |
| `sage-3` (Jinhou) | Plenty more of me! |
| `sage-4` (Jinhou) | Surrounded by greatness! |
| `doom-1` | I. Am. Doom. (Hektor, Doom event and ult) |

## Pick, win and knockout lines

Pick plays when you tap a champion on the home screen; knockout when a fighter is knocked out; win for the winner about 1.6 s after. Lines live in `MOMENT_LINES` in `src/data/voiceLines.ts`.

| File name | Line |
| --- | --- |
| `brakka-pick-1` | Brakka fight now! |
| `brakka-pick-2` | Brakka ready. Give axe. |
| `brakka-win-1` | Brakka win. Easy. |
| `brakka-win-2` | Bag full of victory! |
| `brakka-ko-1` | Brakka... get up... later. |
| `brakka-ko-2` | Not done. Never done. |
| `lyra-pick-1` | The stars are watching. |
| `lyra-pick-2` | Let's light up the sky. |
| `lyra-win-1` | Written in the stars. |
| `lyra-win-2` | Another star for my collection. |
| `lyra-ko-1` | The night grows dark... |
| `lyra-ko-2` | Even stars fall. |
| `pebble-pick-1` | Pebble... rolls in. |
| `pebble-pick-2` | Small rock. Big plans. |
| `pebble-win-1` | Solid. |
| `pebble-win-2` | Rock beats everything. |
| `pebble-ko-1` | Just... a little crack. |
| `pebble-ko-2` | Back to gravel. |
| `wren-pick-1` | Eyes up. I've got this. |
| `wren-pick-2` | Quiver's full! |
| `wren-win-1` | Right on target! |
| `wren-win-2` | Never missed a thing. |
| `wren-ko-1` | Out of arrows... |
| `wren-ko-2` | I didn't see that coming. |
| `kesh-pick-1` | You won't see me coming. |
| `kesh-pick-2` | The veil opens. |
| `kesh-win-1` | Clean. |
| `kesh-win-2` | Gone without a trace. |
| `kesh-ko-1` | Back to the shadows... |
| `kesh-ko-2` | Seen... at last. |
| `varro-pick-1` (Varrie) | A hundred blades, at your service. |
| `varro-pick-2` (Varrie) | Let's see your steel. |
| `varro-win-1` (Varrie) | Not a scratch on my blades! |
| `varro-win-2` (Varrie) | Sharpest in the arena. |
| `varro-ko-1` (Varrie) | My blades... scattered. |
| `varro-ko-2` (Varrie) | Dulled, for now. |
| `hektor-pick-1` | Doom has chosen you. |
| `hektor-pick-2` | Kneel, and fight. |
| `hektor-win-1` | As foretold. |
| `hektor-win-2` | Doom is inevitable. |
| `hektor-ko-1` | Doom... delayed. |
| `hektor-ko-2` | This is not the end of Doom. |
| `searra-pick-1` | The fire rises. |
| `searra-pick-2` | The hearth is warm. For now. |
| `searra-win-1` | Burned to a crisp. |
| `searra-win-2` | Nothing left but embers. |
| `searra-ko-1` | My fire... flickers. |
| `searra-ko-2` | The flame will return. |
| `rex-pick-1` | Rex Revenue, at your service! |
| `rex-pick-2` | Have I got a deal for you! |
| `rex-win-1` | Sold! |
| `rex-win-2` | A very profitable quarter. |
| `rex-ko-1` | No refunds... |
| `rex-ko-2` | I'll circle back. |
| `burdock-pick-1` | Let's plant something. |
| `burdock-pick-2` | Every seed counts. |
| `burdock-win-1` | A fine harvest. |
| `burdock-win-2` | Blooming lovely. |
| `burdock-ko-1` | Back to the soil... |
| `burdock-ko-2` | Pruned. |
| `fizzwick-pick-1` | Fizzwick's on the job! |
| `fizzwick-pick-2` | Who wants explosions? |
| `fizzwick-win-1` | Kaboom! Ha! |
| `fizzwick-win-2` | Science wins again! |
| `fizzwick-ko-1` | Ow. Too much boom. |
| `fizzwick-ko-2` | Back to the workshop... |
| `tilly-pick-1` | Walkies, Bolt! |
| `tilly-pick-2` | He only bites on purpose. |
| `tilly-win-1` | Who's a good boy? Bolt is! |
| `tilly-win-2` | And no parts left over! |
| `tilly-ko-1` | Bolt... stay... |
| `tilly-ko-2` | Bolt, fetch... help... |
| `sage-pick-1` (Jinhou) | The Great Sage has arrived! |
| `sage-pick-2` (Jinhou) | Hold my peach. |
| `sage-win-1` (Jinhou) | Go on, you may bow. |
| `sage-win-2` (Jinhou) | Not even one hair out of place. |
| `sage-ko-1` (Jinhou) | Just a clone... |
| `sage-ko-2` (Jinhou) | Five hundred years... again? |
