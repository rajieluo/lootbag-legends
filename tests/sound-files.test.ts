import { describe, expect, it } from 'vitest';
import { hitSound, OLD_SOUNDS } from '../src/audio/hitSounds';
import { CHAMPION_LIST } from '../src/data/champions';
import { SOUND_FILES, SOUND_VARIANTS, groupSounds } from '../src/data/soundFiles';
import { ULT_VOICE } from '../src/data/voiceLines';

const SFX_NAMES = ['click', 'buy', 'sell', 'pickup', 'place', 'rotate', 'combine', 'reroll', 'lock', 'unlock', 'deny', 'fightStart',
  'hit', 'hitRanged', 'hitMagic', 'crit', 'critMagic', 'burnTick', 'shield', 'stun', 'slow', 'knock', 'block', 'thorns',
  'grow', 'revive', 'stasis', 'veil', 'fatigue', 'wall', 'clash', 'rockDrop', 'rockBlock', 'rockBreak', 'rockBump', 'mineSet', 'mineBoom', 'minePop',
  'beam', 'orbital', 'swing', 'cash', 'bark', 'rebuilt', 'death', 'win', 'lose', 'runWon', 'runLost', 'doomLock', 'doomReveal'].map((n) => n.toLowerCase());

/** Landings and moments that only have a recording (hitSounds.ts and BattleScene). */
const EXTRA = ['land:piercingarrow', 'land:recallslash', 'land:fire', 'land:gorge', 'land:nip',
  'fx:heal', 'fx:bladedrop', 'fx:part', 'fx:clonepop', 'fx:berserk', 'fx:trapset', 'fx:snare'];

describe('recorded sound files', () => {
  it('groups variants by sound, skill and ult', () => {
    expect(groupSounds(['hit-2', 'hit-1', 'hitmagic-1', 'cast-lyra-1', 'cast-lyra-2-1', 'cast-lyra-2-2', 'ult-wren', 'ult-kesh-1'])).toEqual({
      hit: ['hit-1', 'hit-2'], hitmagic: ['hitmagic-1'], 'cast:lyra:0': ['cast-lyra-1'], 'cast:lyra:1': ['cast-lyra-2-1', 'cast-lyra-2-2'],
      'ult:wren': ['ult-wren'], 'ult:kesh': ['ult-kesh-1'],
    });
  });

  it('every file in sounds/ names a real sound or champion', () => {
    const champs = Object.keys(ULT_VOICE);
    const bad = Object.keys(SOUND_FILES).filter((name) => {
      const g = Object.keys(groupSounds([name]))[0];
      if (!g) return true;
      const [set, id] = g.split(':');
      if (set === 'cast' || set === 'ult') return ![...champs, 'searradragon'].includes(id);
      if (set === 'strike' || set === 'shoot') return !champs.includes(id);
      if (set === 'land' || set === 'fx') return !EXTRA.includes(g);
      return !SFX_NAMES.includes(g.toLowerCase());
    });
    expect(bad, 'rename these files in sounds/ (see src/data/soundFiles.ts)').toEqual([]);
  });

  it('gives every champion except Rex and Burdock recorded skills, ult and basic attack', () => {
    for (const c of CHAMPION_LIST) {
      const keys = [`cast:${c.id}:0`, `cast:${c.id}:1`, `ult:${c.id}`, c.id === 'wren' ? 'hitranged' : `strike:${c.id}`];
      if (c.auto?.projectile) keys.push(`shoot:${c.id}`);
      for (const k of keys) expect(!!SOUND_VARIANTS[k], k).toBe(!OLD_SOUNDS.has(c.id));
    }
  });

  it('picks the sound of a hit', () => {
    const hit = (skill?: string, magic = false, crit = false) => ({ skill, magic, crit });
    expect(hitSound('kesh', hit(undefined, true), false)).toEqual({ key: 'strike:kesh', base: 'hitMagic' });
    expect(hitSound('varro', hit(undefined, false, true), false)).toEqual({ key: 'strike:varro', base: 'crit', crit: 'crit' });
    expect(hitSound('wren', hit('Piercing Arrow'), false).key).toBe('land:piercingarrow');
    expect(hitSound('wren', hit('Volley'), false).key).toBe('hitRanged');
    expect(hitSound('brakka', hit('Shield Bash'), false)).toEqual({ base: 'hit' });
    // burns sizzle, whatever caused them
    for (const b of ['Burn', 'Fire Wall', 'Burning Ground', 'Tar Burn', 'Scorched Earth']) expect(hitSound('hektor', hit(b, true), false)).toEqual({ base: 'burnTick' });
    // Rex and Burdock (and his plants) keep the synthesized hits for now
    expect(hitSound('rex', hit(), true)).toEqual({ base: 'hitRanged', synthOnly: true });
    expect(hitSound('burdock', hit('Thornbush'), false)).toEqual({ base: 'hit', synthOnly: true });
  });

  it('every skill with its own landing sound exists', () => {
    const names = CHAMPION_LIST.flatMap((c) => [...c.skills, ...(c.dragonSkills ?? [])].map((k) => k.name).concat(c.ult.name));
    for (const n of ['Piercing Arrow', 'Fireblast', 'Flame Wave', 'Dragonborn', 'Fury Wing', 'Gorge', 'Shield Bash', 'Seismic Slam', 'Arcane Lance', 'Repulse', 'Rockfist', 'Landslide', 'Blast Mine', 'Big Boom', 'Volley']) expect(names, n).toContain(n);
  });
});
