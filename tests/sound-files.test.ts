import { describe, expect, it } from 'vitest';
import { SOUND_FILES, groupSounds } from '../src/data/soundFiles';
import { ULT_VOICE } from '../src/data/voiceLines';

const SFX_NAMES = ['click', 'buy', 'sell', 'pickup', 'place', 'rotate', 'combine', 'reroll', 'lock', 'unlock', 'deny', 'fightStart',
  'hit', 'hitRanged', 'hitMagic', 'crit', 'critMagic', 'burnTick', 'shield', 'stun', 'slow', 'knock', 'block', 'thorns',
  'grow', 'revive', 'stasis', 'veil', 'fatigue', 'wall', 'clash', 'rockDrop', 'rockBlock', 'rockBreak', 'rockBump', 'mineSet', 'mineBoom', 'minePop',
  'beam', 'orbital', 'swing', 'cash', 'death', 'win', 'lose', 'runWon', 'runLost', 'doomLock', 'doomReveal'].map((n) => n.toLowerCase());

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
      if (g.startsWith('cast:') || g.startsWith('ult:')) return !champs.includes(g.split(':')[1]);
      return !SFX_NAMES.includes(g.toLowerCase());
    });
    expect(bad, 'rename these files in sounds/ (see src/data/soundFiles.ts)').toEqual([]);
  });
});
