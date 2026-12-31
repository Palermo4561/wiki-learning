import { describe, expect, it } from 'vitest';
import { buildImmediateQuizPrompt } from '../../apps/extension/src/ai/prompts/immediate-quiz';
import {
  mixedImmediateQuizProfile,
  buildMixedImmediateQuizPrompt,
} from '../../apps/extension/src/ai/quiz-profiles/mixed';
import {
  immediateQuizConstraint,
  immediateQuizSchema,
} from '../../apps/extension/src/ai/schemas/immediate-quiz';
import { mixedImmediateQuizSchema } from '../../apps/extension/src/ai/schemas/immediate-quiz-mixed';
import { gradeImmediateQuestion } from '../../apps/extension/src/article/quiz-grading';

const validMcq = {
  questions: [
    {
      type: 'multiple_choice',
      question: 'Which river?',
      options: [
        { id: 'a', text: 'Bode' },
        { id: 'b', text: 'Elbe' },
      ],
      correctOptionId: 'a',
      explanation: 'The paragraph names the Bode.',
    },
  ],
};
const validMixed = {
  questions: [
    ...validMcq.questions,
    {
      type: 'fill_blank',
      question: 'The river is the ____.',
      acceptedAnswers: ['Bode'],
      explanation: 'This is stated in the paragraph.',
    },
  ],
};

describe('active MCQ-only quiz profile', () => {
  it('composes shared prompt rules with multiple-choice-only instructions', () => {
    const prompt = buildImmediateQuizPrompt(['The Bode flows through the Harz mountains.']);
    expect(prompt).toContain('Use only supported details');
    expect(prompt).toContain('Use only multiple_choice questions');
    expect(prompt).toContain('Prompt version: immediate-quiz-v3');
    expect(prompt).not.toContain('fill_blank');
    expect(prompt).not.toContain('____');
  });

  it('accepts MCQ output and excludes fill-in items from schema and response constraint', () => {
    expect(immediateQuizSchema.safeParse(validMcq).success).toBe(true);
    expect(immediateQuizSchema.safeParse(validMixed).success).toBe(false);
    const constraint = JSON.stringify(immediateQuizConstraint);
    expect(constraint).toContain('multiple_choice');
    expect(constraint).not.toContain('fill_blank');
  });

  it('rejects invalid options, unknown correct IDs, and duplicate questions', () => {
    const duplicateOptions = {
      questions: [
        {
          type: 'multiple_choice',
          question: 'Which river?',
          options: [
            { id: 'a', text: 'Bode' },
            { id: 'a', text: 'Bode' },
          ],
          correctOptionId: 'a',
          explanation: 'Stated.',
        },
      ],
    };
    expect(immediateQuizSchema.safeParse(duplicateOptions).success).toBe(false);
    const unknown = {
      questions: [
        {
          type: 'multiple_choice',
          question: 'Which river?',
          options: [
            { id: 'a', text: 'Bode' },
            { id: 'b', text: 'Elbe' },
          ],
          correctOptionId: 'z',
          explanation: 'Stated.',
        },
      ],
    };
    expect(immediateQuizSchema.safeParse(unknown).success).toBe(false);
    const duplicateQuestions = {
      questions: [validMcq.questions[0]!, { ...validMcq.questions[0]! }],
    };
    expect(immediateQuizSchema.safeParse(duplicateQuestions).success).toBe(false);
  });
});

describe('inactive mixed quiz profile', () => {
  it('retains mixed prompt instructions and schema for future reactivation', () => {
    expect(mixedImmediateQuizSchema.safeParse(validMixed).success).toBe(true);
    const prompt = buildMixedImmediateQuizPrompt(['The Bode flows through the Harz mountains.']);
    expect(prompt).toContain('fill_blank');
    expect(prompt).toContain('____');
    expect(mixedImmediateQuizProfile.id).toBe('mixed');
  });
});

describe('gradeImmediateQuestion', () => {
  it('grades multiple-choice answers by the correct option ID', () => {
    const question = immediateQuizSchema.parse(validMcq).questions[0]!;
    expect(gradeImmediateQuestion(question, 'a')).toBe(true);
    expect(gradeImmediateQuestion(question, 'b')).toBe(false);
    expect(gradeImmediateQuestion(question, '')).toBe(false);
  });

  it('keeps mixed-mode fill-in grading available', () => {
    const question = mixedImmediateQuizSchema
      .parse(validMixed)
      .questions.find((item) => item.type === 'fill_blank')!;
    expect(gradeImmediateQuestion(question, '  bode!  ')).toBe(true);
    expect(gradeImmediateQuestion({ ...question, acceptedAnswers: ['Osman I'] }, 'OSMAN   I')).toBe(
      true,
    );
    expect(gradeImmediateQuestion(question, 'Elbe')).toBe(false);
  });
});
