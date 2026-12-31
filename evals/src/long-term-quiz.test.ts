import { describe, expect, it } from 'vitest';
import { buildLongTermQuizPrompt } from '../../apps/extension/src/ai/prompts/long-term-quiz';
import {
  longTermQuizConstraint,
  validateLongTermQuizForFacts,
} from '../../apps/extension/src/ai/schemas/long-term-quiz';

const valid = {
  questions: [
    {
      type: 'multiple_choice',
      question: 'Why did the river flood?',
      options: [
        { id: 'a', text: 'Heavy rain' },
        { id: 'b', text: 'Drought' },
      ],
      correctOptionId: 'a',
      factIds: ['p1-fact-0'],
      explanation: 'The supplied fact links rainfall to flooding.',
    },
  ],
};

describe('long-term quiz contract', () => {
  it('builds a synthesis prompt from supplied fact IDs and validates their references', () => {
    const prompt = buildLongTermQuizPrompt([
      { id: 'p1-fact-0', statement: 'Heavy rain caused flooding.' },
    ]);
    expect(prompt).toContain('p1-fact-0');
    expect(prompt).toContain('synthesis');
    expect(validateLongTermQuizForFacts(valid, ['p1-fact-0']).success).toBe(true);
    expect(validateLongTermQuizForFacts(valid, ['other']).success).toBe(false);
    expect(JSON.stringify(longTermQuizConstraint)).not.toContain('fill_blank');
  });
});
