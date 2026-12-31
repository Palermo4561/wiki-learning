// Inactive mixed-format profile retained for future use; the extension defaults to MCQ-only.
import { buildImmediateQuizBasePrompt } from '../prompts/immediate-quiz-base';
import {
  mixedImmediateQuizConstraint,
  mixedImmediateQuizSchema,
} from '../schemas/immediate-quiz-mixed';

export const mixedImmediateQuizProfile = {
  id: 'mixed',
  promptVersion: 'immediate-quiz-v2',
  instructions:
    'Use a mix of multiple_choice and fill_blank when suitable. Multiple choice: 2–6 distinct options with unique IDs and one correctOptionId that matches an option. Fill blank: the question must contain the literal marker ____ exactly where the answer belongs; unmarked questions are invalid. If you cannot write a clear cloze question, use multiple_choice or omit that question. Provide 1–5 nonempty acceptedAnswers. Every item needs a brief explanation. No extra fields.',
  schema: mixedImmediateQuizSchema,
  responseConstraint: mixedImmediateQuizConstraint,
} as const;

export function buildMixedImmediateQuizPrompt(paragraphs: readonly string[]): string {
  return buildImmediateQuizBasePrompt(
    paragraphs,
    mixedImmediateQuizProfile.instructions,
    mixedImmediateQuizProfile.promptVersion,
  );
}
