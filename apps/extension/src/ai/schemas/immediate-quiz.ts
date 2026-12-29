import { z } from 'zod';

export const immediateQuizSchema = z.object({
  question: z.string().trim().min(1).max(500),
  answer: z.string().trim().min(1).max(1000),
  explanation: z.string().trim().min(1).max(1000),
}).strict();

export const immediateQuizConstraint: Record<string, unknown> = {
  type: 'object', properties: {
    question: { type: 'string' }, answer: { type: 'string' }, explanation: { type: 'string' },
  }, required: ['question', 'answer', 'explanation'], additionalProperties: false,
};
