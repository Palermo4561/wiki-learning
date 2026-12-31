import { describe, expect, it } from 'vitest';
import { buildFactSheetPrompt } from '../../apps/extension/src/ai/prompts/fact-sheet';
import {
  createFactSheetConstraint,
  validateFactSheetForParagraphIds,
} from '../../apps/extension/src/ai/schemas/fact-sheet';

describe('fact sheet contract', () => {
  it('prompts for grounded facts with paragraph provenance', () => {
    const prompt = buildFactSheetPrompt([{ id: 'p1', text: 'The Bode flows through the Harz.' }]);
    expect(prompt).toContain('sourceParagraphIds');
    expect(prompt).toContain('p1');
    expect(prompt).toContain('copied exactly');
  });
  it('accepts valid facts and rejects malformed facts or unknown paragraph references', () => {
    const valid = {
      facts: [{ statement: 'The Bode flows through the Harz.', sourceParagraphIds: ['p1'] }],
    };
    expect(validateFactSheetForParagraphIds(valid, ['p1']).success).toBe(true);
    expect(validateFactSheetForParagraphIds(valid, ['p2']).success).toBe(false);
    expect(
      validateFactSheetForParagraphIds({ facts: [{ statement: '', sourceParagraphIds: [] }] }, [
        'p1',
      ]).success,
    ).toBe(false);
    expect(JSON.stringify(createFactSheetConstraint(['p1', 'p2']))).toContain('"enum":["p1","p2"]');
  });
});
