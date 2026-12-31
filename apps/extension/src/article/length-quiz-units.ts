import type { ExtractedArticle } from './extract-paragraphs';
import type { ParagraphQuizGroup, SectionQuizUnits } from './paragraph-quiz-units';

export const MIN_PARTITION_CHARACTERS = 350;
export interface LengthPartitionOptions {
  targetMinimum: number;
  remainderThreshold: number;
  earlySplitCurrentMinimum: number;
  earlySplitNextThreshold: number;
}
export const DEFAULT_LENGTH_PARTITION_OPTIONS: LengthPartitionOptions = {
  targetMinimum: 500,
  remainderThreshold: 400,
  earlySplitCurrentMinimum: 300,
  earlySplitNextThreshold: 1100,
};

/** Deterministically groups quiz-worthy paragraphs without invoking a model. */
export function createLengthBasedQuizUnits(
  article: ExtractedArticle,
  options: LengthPartitionOptions = DEFAULT_LENGTH_PARTITION_OPTIONS,
): SectionQuizUnits[] {
  const sections = new Map<string, { heading: string; groups: ParagraphQuizGroup[] }>();
  for (const paragraph of article.paragraphs) {
    if (paragraph.text.trim().length < 40) continue;
    const section = sections.get(paragraph.sectionId) ?? {
      heading: paragraph.sectionHeading,
      groups: [],
    };
    section.groups.push({ paragraphIds: [paragraph.id], quizWorthy: true });
    sections.set(paragraph.sectionId, section);
  }

  return [...sections].map(([sectionId, section]) => ({
    sectionId,
    sectionHeading: section.heading,
    groups: groupSection(section.groups, article.paragraphs, options),
  }));
}

function groupSection(
  groups: ParagraphQuizGroup[],
  paragraphs: ExtractedArticle['paragraphs'],
  options: LengthPartitionOptions,
): ParagraphQuizGroup[] {
  const textById = new Map(paragraphs.map((paragraph) => [paragraph.id, paragraph.text]));
  const result: ParagraphQuizGroup[] = [];
  let current: string[] = [];
  let length = 0;
  for (let i = 0; i < groups.length; i += 1) {
    const id = groups[i]!.paragraphIds[0];
    const nextLength = textById.get(id)?.trim().length ?? 0;
    if (
      length >= options.earlySplitCurrentMinimum &&
      nextLength > options.earlySplitNextThreshold
    ) {
      result.push({ paragraphIds: [...current], quizWorthy: true });
      current = [];
      length = 0;
    }
    current.push(id);
    length += nextLength;
    if (length < options.targetMinimum) continue;
    const remainingLength = groups
      .slice(i + 1)
      .reduce((sum, group) => sum + (textById.get(group.paragraphIds[0])?.trim().length ?? 0), 0);
    if (remainingLength >= options.remainderThreshold) {
      result.push({ paragraphIds: [...current], quizWorthy: true });
      current = [];
      length = 0;
    } else {
      for (const remainder of groups.slice(i + 1)) current.push(remainder.paragraphIds[0]);
      break;
    }
  }
  if (current.length) result.push({ paragraphIds: [...current], quizWorthy: true });
  return result;
}
