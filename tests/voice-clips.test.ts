import { describe, expect, it } from 'vitest';
import { CLIP_FILES, VOICE_CLIPS, clipSlots } from '../src/data/voiceClips';
import { ULT_VOICE } from '../src/data/voiceLines';

describe('recorded voice clips', () => {
  it('every file in voice/ is named after a line (<championId>-<lineNumber>, or doom-1)', () => {
    const slots = clipSlots();
    const unknown = Object.keys(CLIP_FILES).filter((name) => !(name in slots));
    expect(unknown, `rename these files in voice/; valid names: ${Object.keys(slots).join(', ')}`).toEqual([]);
  });

  it('maps each file to its line', () => {
    const slots = clipSlots();
    for (const name of Object.keys(CLIP_FILES)) expect(VOICE_CLIPS[slots[name]]).toBe(CLIP_FILES[name]);
  });

  it('numbers lines from 1 in voiceLines.ts order', () => {
    expect(clipSlots()['lyra-1']).toBe('Make a wish!');
    expect(clipSlots()['doom-1']).toBe('I. Am. Doom.');
  });

  it('every champion has 2 pick, 2 win and 2 knockout lines, each with a clip', () => {
    // The Great Sage's lines aren't recorded yet: they play in the robot voice until his clips land in voice/.
    const NOT_RECORDED = new Set(['sage']);
    for (const [id, v] of Object.entries(ULT_VOICE)) {
      for (const set of ['pick', 'win', 'ko'] as const) {
        expect(v[set], `${id} ${set}`).toHaveLength(2);
        if (NOT_RECORDED.has(id)) continue;
        for (let n = 1; n <= 2; n++) expect(CLIP_FILES[`${id}-${set}-${n}`], `voice/${id}-${set}-${n}`).toBeTruthy();
      }
    }
    expect(clipSlots()['kesh-win-1']).toBe('Clean.');
  });
});
