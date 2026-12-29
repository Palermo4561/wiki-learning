import type { PartitionResult } from './schemas/partition';
import type { ExtractedArticle } from '../article/extract-paragraphs';

export interface SectionPartition {
  sectionId: string;
  sectionHeading: string;
  groups: PartitionResult['groups'];
}

/** MVP default: every extracted paragraph is an independent quiz unit. */
export function partitionParagraphsIndividually(article: ExtractedArticle): SectionPartition[] {
  const sections = new Map<string, SectionPartition>();
  for (const paragraph of article.paragraphs) {
    const section = sections.get(paragraph.sectionId) ?? {
      sectionId: paragraph.sectionId,
      sectionHeading: paragraph.sectionHeading,
      groups: [],
    };
    section.groups.push({ paragraphIds: [paragraph.id], quizWorthy: true });
    sections.set(paragraph.sectionId, section);
  }
  return [...sections.values()];
}
