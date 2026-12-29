// Deferred LLM partitioning pipeline. The active MVP flow uses deterministic paragraph quiz units.
import { buildPartitionPrompt } from './prompts/partition';
import {
  partitionResponseConstraint,
  validatePartitionResult,
  type PartitionResult,
} from './schemas/partition';
import type { TextGenerationProvider } from './provider';
import type { ExtractedArticle, ExtractedParagraph } from '../article/extract-paragraphs';

export interface SectionPartition {
  sectionId: string;
  sectionHeading: string;
  groups: PartitionResult['groups'];
}

export interface PartitionProgress {
  sectionHeading: string;
  sectionIndex: number;
  sectionCount: number;
  attempt: number;
}

export async function partitionArticleSections(
  article: ExtractedArticle,
  provider: TextGenerationProvider,
  onProgress?: (progress: PartitionProgress) => void,
): Promise<SectionPartition[]> {
  const sections = new Map<string, { heading: string; paragraphs: ExtractedParagraph[] }>();
  for (const paragraph of article.paragraphs) {
    const section = sections.get(paragraph.sectionId) ?? {
      heading: paragraph.sectionHeading,
      paragraphs: [],
    };
    section.paragraphs.push(paragraph);
    sections.set(paragraph.sectionId, section);
  }

  const results: SectionPartition[] = [];
  let sectionIndex = 0;
  for (const [sectionId, section] of sections) {
    sectionIndex += 1;
    const promptParagraphs = section.paragraphs.map(({ id, text }) => ({ id, text }));
    const expectedIds = promptParagraphs.map(({ id }) => id);
    const prompt = buildPartitionPrompt(promptParagraphs);
    let lastError: unknown;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      onProgress?.({
        sectionHeading: section.heading,
        sectionIndex,
        sectionCount: sections.size,
        attempt: attempt + 1,
      });
      const response = await provider.generate(prompt, {
        responseConstraint: partitionResponseConstraint,
      });
      try {
        const parsed: unknown = JSON.parse(response);
        const validated = validatePartitionResult(parsed, expectedIds);
        results.push({
          sectionId,
          sectionHeading: section.heading,
          groups: validated.groups,
        });
        lastError = undefined;
        break;
      } catch (error) {
        lastError = error;
      }
    }

    if (lastError !== undefined) {
      const message = lastError instanceof Error ? lastError.message : 'Invalid model response.';
      throw new Error(`Could not partition section “${section.heading}”: ${message}`);
    }
  }

  return results;
}
