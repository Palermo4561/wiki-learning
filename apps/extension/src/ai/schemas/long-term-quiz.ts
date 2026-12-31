import { z } from 'zod';
import {
  multipleChoiceQuestionSchema,
  createImmediateQuizConstraint,
  multipleChoiceQuestionConstraint,
  rejectDuplicateQuestionText,
} from './immediate-quiz-question-types';
export const longTermQuestionSchema = multipleChoiceQuestionSchema
  .extend({ factIds: z.array(z.string().min(1)).min(1) })
  .strict();
export const longTermQuizSchema = z
  .object({ questions: z.array(longTermQuestionSchema).min(1).max(5) })
  .strict()
  .superRefine((quiz, ctx) => rejectDuplicateQuestionText(quiz.questions, ctx));
export const longTermQuizConstraint = createImmediateQuizConstraint([
  {
    ...multipleChoiceQuestionConstraint,
    properties: {
      ...(multipleChoiceQuestionConstraint.properties as object),
      factIds: { type: 'array', minItems: 1, items: { type: 'string' } },
    },
    required: [...(multipleChoiceQuestionConstraint.required as string[]), 'factIds'],
  },
]);

export function validateLongTermQuizForFacts(value: unknown, allowedFactIds: readonly string[]) {
  const parsed = longTermQuizSchema.safeParse(value);
  if (!parsed.success) return parsed;
  const allowed = new Set(allowedFactIds);
  const unknown = parsed.data.questions.flatMap((question) =>
    question.factIds.filter((id) => !allowed.has(id)),
  );
  if (unknown.length)
    return {
      success: false as const,
      error: new Error(
        'Cumulative quiz references unknown facts: ' + [...new Set(unknown)].join(', '),
      ),
    };
  return parsed;
}
