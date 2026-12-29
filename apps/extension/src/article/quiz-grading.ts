import type { z } from 'zod';
import type { immediateQuestionSchema } from '../ai/schemas/immediate-quiz';

type ImmediateQuestion = z.infer<typeof immediateQuestionSchema>;

function normalizeAnswer(value: string): string {
  return value.toLocaleLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/gu, ' ').trim();
}

export function gradeImmediateQuestion(question: ImmediateQuestion, answer: string): boolean {
  if (question.type === 'multiple_choice') return answer === question.correctOptionId;
  const normalizedAnswer = normalizeAnswer(answer);
  return question.acceptedAnswers.some((accepted) => normalizeAnswer(accepted) === normalizedAnswer);
}
