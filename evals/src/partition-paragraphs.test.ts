import { describe, expect, it } from 'vitest';
import { partitionParagraphsIndividually } from '../../apps/extension/src/ai/partition-paragraphs';
import type { ExtractedArticle } from '../../apps/extension/src/article/extract-paragraphs';

describe('partitionParagraphsIndividually', () => {
  it('makes one quiz unit per paragraph and preserves section boundaries/order', () => {
    const article: ExtractedArticle = {
      title: 'Example',
      paragraphs: [
        { id: 'p1', sectionId: '0', sectionHeading: 'Lead section', text: 'A' },
        { id: 'p2', sectionId: '0', sectionHeading: 'Lead section', text: 'B' },
        { id: 'p3', sectionId: '2', sectionHeading: 'History', text: 'C' },
      ],
    };

    expect(partitionParagraphsIndividually(article)).toEqual([
      {
        sectionId: '0',
        sectionHeading: 'Lead section',
        groups: [
          { paragraphIds: ['p1'], quizWorthy: true },
          { paragraphIds: ['p2'], quizWorthy: true },
        ],
      },
      {
        sectionId: '2',
        sectionHeading: 'History',
        groups: [{ paragraphIds: ['p3'], quizWorthy: true }],
      },
    ]);
  });

  it('returns no units for an article with no eligible paragraphs', () => {
    expect(partitionParagraphsIndividually({ title: 'Empty', paragraphs: [] })).toEqual([]);
  });
});
