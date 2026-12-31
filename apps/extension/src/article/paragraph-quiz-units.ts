// Deferred paragraph quiz units partitioning pipeline. The active MVP flow uses deterministic set length quiz units.
import type { ExtractedArticle } from './extract-paragraphs';

export interface ParagraphQuizGroup {
  paragraphIds: string[];
  quizWorthy: boolean;
}

export interface SectionQuizUnits {
  sectionId: string;
  sectionHeading: string;
  groups: ParagraphQuizGroup[];
}

export function getQuizButtonParagraphIds(sections: readonly SectionQuizUnits[]): string[] {
  return sections.flatMap((section) =>
    section.groups
      .filter((group) => group.quizWorthy)
      .map((group) => group.paragraphIds[group.paragraphIds.length - 1]!)
      .filter(Boolean),
  );
}

/** Inactive fallback: one quiz unit per extracted paragraph. */
export function createParagraphQuizUnits(article: ExtractedArticle): SectionQuizUnits[] {
  const sections = new Map<string, SectionQuizUnits>();
  for (const paragraph of article.paragraphs) {
    const section = sections.get(paragraph.sectionId) ?? {
      sectionId: paragraph.sectionId,
      sectionHeading: paragraph.sectionHeading,
      groups: [],
    };
    section.groups.push({
      paragraphIds: [paragraph.id],
      quizWorthy: paragraph.text.trim().length >= 40,
    });
    sections.set(paragraph.sectionId, section);
  }
  return [...sections.values()];
}
