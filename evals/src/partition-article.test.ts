import { describe, expect, it, vi } from 'vitest';
import { partitionArticleSections } from '../../apps/extension/src/ai/partition-article';
import type { TextGenerationProvider } from '../../apps/extension/src/ai/provider';
import type { ExtractedArticle } from '../../apps/extension/src/article/extract-paragraphs';

const article: ExtractedArticle = {
  title: 'Example',
  paragraphs: [
    { id: 'paragraph-0001', sectionId: '0', sectionHeading: 'Lead section', text: 'Lead facts.' },
    { id: 'paragraph-0002', sectionId: '2', sectionHeading: 'History', text: 'History facts.' },
    {
      id: 'paragraph-0003',
      sectionId: '2',
      sectionHeading: 'History',
      text: 'More history facts.',
    },
  ],
};

function providerFor(generate: TextGenerationProvider['generate']): TextGenerationProvider {
  return { getAvailability: async () => 'available', generate };
}

describe('partitionArticleSections', () => {
  it('partitions each section separately and returns validated groups', async () => {
    const generate = vi
      .fn<TextGenerationProvider['generate']>()
      .mockResolvedValueOnce(
        JSON.stringify({
          groups: [{ paragraphIds: ['paragraph-0001'], quizWorthy: true }],
        }),
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          groups: [{ paragraphIds: ['paragraph-0002', 'paragraph-0003'], quizWorthy: true }],
        }),
      );

    const result = await partitionArticleSections(article, providerFor(generate));

    expect(result).toEqual([
      {
        sectionId: '0',
        sectionHeading: 'Lead section',
        groups: [{ paragraphIds: ['paragraph-0001'], quizWorthy: true }],
      },
      {
        sectionId: '2',
        sectionHeading: 'History',
        groups: [{ paragraphIds: ['paragraph-0002', 'paragraph-0003'], quizWorthy: true }],
      },
    ]);
    expect(generate).toHaveBeenCalledTimes(2);
    expect(generate.mock.calls[0]?.[0]).toContain('paragraph-0001');
    expect(generate.mock.calls[0]?.[0]).not.toContain('paragraph-0002');
    expect(generate.mock.calls[1]?.[0]).toContain('paragraph-0002');
    expect(generate.mock.calls[1]?.[0]).not.toContain('paragraph-0001');
  });

  it('retries once when the model output fails deterministic validation', async () => {
    const generate = vi
      .fn<TextGenerationProvider['generate']>()
      .mockResolvedValueOnce(
        JSON.stringify({ groups: [{ paragraphIds: ['invented-id'], quizWorthy: true }] }),
      )
      .mockResolvedValueOnce(
        JSON.stringify({ groups: [{ paragraphIds: ['paragraph-0001'], quizWorthy: true }] }),
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          groups: [{ paragraphIds: ['paragraph-0002', 'paragraph-0003'], quizWorthy: true }],
        }),
      );

    await expect(partitionArticleSections(article, providerFor(generate))).resolves.toHaveLength(2);
    expect(generate).toHaveBeenCalledTimes(3);
    expect(generate.mock.calls[0]?.[0]).toBe(generate.mock.calls[1]?.[0]);
  });

  it('fails clearly after two invalid responses', async () => {
    const generate = vi
      .fn<TextGenerationProvider['generate']>()
      .mockResolvedValue(JSON.stringify({ groups: [] }));

    await expect(partitionArticleSections(article, providerFor(generate))).rejects.toThrow(
      'Could not partition section “Lead section”',
    );
    expect(generate).toHaveBeenCalledTimes(2);
  });
});
