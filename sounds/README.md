# Recorded sound effects

Made with ElevenLabs Sound Effects (Creator plan, commercial use). The build embeds every file here;
any sound without a file keeps its synthesized version in `src/audio/sfx.ts`, except `land-` and `fx-` sounds, which have none.

- `<sound>-<n>.m4a` (MP3 and WAV work too): variants of a named sound (`hit-1`..`hit-4`, `crit-1`, `stun-2`...). A random one plays
  each time. Hit weight still matters: bigger hits play louder and slightly lower.
- `cast-<champ>-1-<n>` / `cast-<champ>-2-<n>`: that champion's A1 / A2. `ult-<champ>-<n>`: the ultimate.
- `cast-searradragon-1` / `-2`: Searra's two abilities while she is a dragon.
- `strike-<champ>-<n>`: that champion's autoattack landing.
  `land-<ability>`: an ability's own impact. `fx-<name>`: small extra moments (heal, trap set, blade drop...).
  `src/audio/hitSounds.ts` decides which one a hit plays.
- Roger went through every sound on Dec 23 and kept the old synthesized one for some: Lyra's and Hektor's basic
  attacks, Repulse, Growth, Shadowstep, the veil, Veil Flurry, Fizzwick's mines, Hair Clone, Orbital Lazer's lock-on
  and fatigue. Stuns, slows, thorns, lifesteal and basic shots leaving are silent on purpose.
- Rex, Burdock and his plants keep the old synthesized hits and abilities on purpose. The shared sounds
  (shield, wall bounce, heal...) are recorded for everyone.
- Delete a file to bring back the synth for that sound. Open the game with `?sfx=synth` to hear the old
  synthesized set, or set `SFX_MODE` to `'synth'` in `src/data/soundFiles.ts` to switch back for everyone.

A test fails if a file name doesn't match a sound or champion.
