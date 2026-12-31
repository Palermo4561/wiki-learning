import { z } from 'zod';

export const multipleChoiceQuestionSchema = z
  .object({
    type: z.literal('multiple_choice'),
    question: z.string().trim().min(1).max(500),
    options: z
      .array(
        z
          .object({ id: z.string().trim().min(1).max(40), text: z.string().trim().min(1).max(250) })
          .strict(),
      )
      .min(2)
      .max(6),
    correctOptionId: z.string().trim().min(1),
    explanation: z.string().trim().min(1).max(1000),
  })
  .strict()
  .superRefine((question, ctx) => {
    const ids = question.options.map((option) => option.id);
    const texts = question.options.map((option) => option.text.toLocaleLowerCase());
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({ code: 'custom', message: 'Option IDs must be unique.' });
    if (new Set(texts).size !== texts.length)
      ctx.addIssue({ code: 'custom', message: 'Option text must be distinct.' });
    if (!ids.includes(question.correctOptionId))
      ctx.addIssue({ code: 'custom', message: 'Correct option ID must reference an option.' });
  });

export const fillBlankQuestionSchema = z
  .object({
    type: z.literal('fill_blank'),
    question: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .refine(
        (question) => /_{4}/u.test(question),
        'Question must contain the literal ____ blank marker.',
      ),
    acceptedAnswers: z.array(z.string().trim().min(1).max(250)).min(1).max(5),
    explanation: z.string().trim().min(1).max(1000),
  })
  .strict();

export const multipleChoiceQuestionConstraint = {
  type: 'object',
  properties: {
    type: { const: 'multiple_choice' },
    question: { type: 'string' },
    options: {
      type: 'array',
      minItems: 2,
      maxItems: 6,
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, text: { type: 'string' } },
        required: ['id', 'text'],
        additionalProperties: false,
      },
    },
    correctOptionId: { type: 'string' },
    explanation: { type: 'string' },
  },
  required: ['type', 'question', 'options', 'correctOptionId', 'explanation'],
  additionalProperties: false,
};

export const fillBlankQuestionConstraint = {
  type: 'object',
  properties: {
    type: { const: 'fill_blank' },
    question: { type: 'string', pattern: '_{4}' },
    acceptedAnswers: { type: 'array', minItems: 1, maxItems: 5, items: { type: 'string' } },
    explanation: { type: 'string' },
  },
  required: ['type', 'question', 'acceptedAnswers', 'explanation'],
  additionalProperties: false,
};

export function createImmediateQuizConstraint(
  questionConstraints: readonly unknown[],
): Record<string, unknown> {
  return {
    type: 'object',
    properties: {
      questions: { type: 'array', minItems: 1, maxItems: 5, items: { oneOf: questionConstraints } },
    },
    required: ['questions'],
    additionalProperties: false,
  };
}

export function rejectDuplicateQuestionText(
  questions: readonly { question: string }[],
  ctx: z.RefinementCtx,
): void {
  const normalized = questions.map((item) =>
    item.question
      .toLocaleLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, '')
      .replace(/\s+/gu, ' ')
      .trim(),
  );
  if (new Set(normalized).size !== normalized.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['questions'],
      message: 'Questions must not be duplicates.',
    });
  }
}
