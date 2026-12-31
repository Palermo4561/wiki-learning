// Inactive mixed-format schema retained for the optional mixed quiz profile.
import { z } from 'zod';
import {
  createImmediateQuizConstraint,
  fillBlankQuestionConstraint,
  fillBlankQuestionSchema,
  multipleChoiceQuestionConstraint,
  multipleChoiceQuestionSchema,
  rejectDuplicateQuestionText,
} from './immediate-quiz-question-types';

export const mixedImmediateQuestionSchema = z.discriminatedUnion('type', [
  multipleChoiceQuestionSchema,
  fillBlankQuestionSchema,
]);
export const mixedImmediateQuizSchema = z
  .object({ questions: z.array(mixedImmediateQuestionSchema).min(1).max(5) })
  .strict()
  .superRefine((quiz, ctx) => rejectDuplicateQuestionText(quiz.questions, ctx));

export const mixedImmediateQuizConstraint = createImmediateQuizConstraint([
  multipleChoiceQuestionConstraint,
  fillBlankQuestionConstraint,
]);
