import { describe, expect, it } from 'vitest';
import { immediateQuizSchema } from '../../apps/extension/src/ai/schemas/immediate-quiz';

describe('immediateQuizSchema', () => {
  it('accepts a bounded question, answer, and explanation', () => {
    expect(immediateQuizSchema.safeParse({ question:'Why?', answer:'Because.', explanation:'The paragraph states this.' }).success).toBe(true);
  });
  it('rejects incomplete or extra model fields', () => {
    expect(immediateQuizSchema.safeParse({ question:'Why?', answer:'Because.' }).success).toBe(false);
    expect(immediateQuizSchema.safeParse({ question:'Why?', answer:'Because.', explanation:'x', html:'<b>x</b>' }).success).toBe(false);
  });
});
