# Recorded sound effects

Made with ElevenLabs Sound Effects (Creator plan, commercial use). The build embeds every file here;
any sound without a file keeps its synthesized version in `src/audio/sfx.ts`.

- `<sound>-<n>.m4a` (MP3 and WAV work too): variants of a named sound (`hit-1`..`hit-4`, `crit-1`, `stun-2`...). A random one plays
  each time. Hit weight still matters: bigger hits play louder and slightly lower.
- `cast-<champ>-1-<n>` / `cast-<champ>-2-<n>`: that champion's A1 / A2. `ult-<champ>-<n>`: the ultimate.
- Delete a file to bring back the synth for that sound. Open the game with `?sfx=synth` to hear the old
  synthesized set, or set `SFX_MODE` to `'synth'` in `src/data/soundFiles.ts` to switch back for everyone.

A test fails if a file name doesn't match a sound or champion.
