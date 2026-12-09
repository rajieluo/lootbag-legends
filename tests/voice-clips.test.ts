import { describe, expect, it } from 'vitest';
import { CLIP_FILES, VOICE_CLIPS, clipSlots } from '../src/data/voiceClips';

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
});
