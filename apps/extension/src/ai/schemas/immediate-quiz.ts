import { z } from 'zod';
import {
  createImmediateQuizConstraint,
  multipleChoiceQuestionConstraint,
  multipleChoiceQuestionSchema,
  rejectDuplicateQuestionText,
} from './immediate-quiz-question-types';

export const immediateQuestionSchema = multipleChoiceQuestionSchema;
export const immediateQuizSchema = z
  .object({ questions: z.array(immediateQuestionSchema).min(1).max(5) })
  .strict()
  .superRefine((quiz, ctx) => rejectDuplicateQuestionText(quiz.questions, ctx));

export const immediateQuizConstraint = createImmediateQuizConstraint([
  multipleChoiceQuestionConstraint,
]);
