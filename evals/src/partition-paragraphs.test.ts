import { describe, expect, it } from 'vitest';
import { createParagraphQuizUnits } from '../../apps/extension/src/article/paragraph-quiz-units';
import type { ExtractedArticle } from '../../apps/extension/src/article/extract-paragraphs';

describe('createParagraphQuizUnits', () => {
  it('makes one quiz unit per paragraph and preserves section boundaries/order', () => {
    const article: ExtractedArticle = {
      title: 'Example',
      paragraphs: [
        { id: 'p1', sectionId: '0', sectionHeading: 'Lead section', text: 'A sufficiently detailed paragraph for a quiz.' },
        { id: 'p2', sectionId: '0', sectionHeading: 'Lead section', text: 'Another sufficiently detailed paragraph for a quiz.' },
        { id: 'p3', sectionId: '2', sectionHeading: 'History', text: 'A third sufficiently detailed paragraph for a quiz.' },
      ],
    };

    expect(createParagraphQuizUnits(article)).toEqual([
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
    expect(createParagraphQuizUnits({ title: 'Empty', paragraphs: [] })).toEqual([]);
  });
});
