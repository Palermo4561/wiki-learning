import {
  mcqOnlyImmediateQuizProfile,
  buildMcqOnlyImmediateQuizPrompt,
} from '../quiz-profiles/mcq-only';

export const IMMEDIATE_QUIZ_PROMPT_VERSION = mcqOnlyImmediateQuizProfile.promptVersion;
export const buildImmediateQuizPrompt = buildMcqOnlyImmediateQuizPrompt;
