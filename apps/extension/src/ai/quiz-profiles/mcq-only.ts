import { buildImmediateQuizBasePrompt } from '../prompts/immediate-quiz-base';
import { immediateQuizConstraint, immediateQuizSchema } from '../schemas/immediate-quiz';

export const mcqOnlyImmediateQuizProfile = {
  id: 'mcq-only',
  promptVersion: 'immediate-quiz-v3',
  instructions:
    'Use only multiple_choice questions. Each question must have 2–6 distinct options with unique IDs and one correctOptionId that matches an option. Every item needs a brief explanation. Do not include any other question type or extra fields.',
  schema: immediateQuizSchema,
  responseConstraint: immediateQuizConstraint,
} as const;

export function buildMcqOnlyImmediateQuizPrompt(paragraphs: readonly string[]): string {
  return buildImmediateQuizBasePrompt(
    paragraphs,
    mcqOnlyImmediateQuizProfile.instructions,
    mcqOnlyImmediateQuizProfile.promptVersion,
  );
}
