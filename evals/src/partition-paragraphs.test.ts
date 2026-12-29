import { describe, expect, it } from 'vitest';
import { createLengthBasedQuizUnits } from '../../apps/extension/src/article/length-quiz-units';
import type { ExtractedArticle } from '../../apps/extension/src/article/extract-paragraphs';

describe('createLengthBasedQuizUnits', () => {
  it('splits at an exact 350-character boundary', () => {
    const article: ExtractedArticle = {
      title: 'Example',
      paragraphs: [
        { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(200) },
        { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(150) },
        { id: 'p3', sectionId: '0', sectionHeading: 'Lead', text: 'c'.repeat(350) },
      ],
    };
    expect(createLengthBasedQuizUnits(article)[0]?.groups.map((group) => group.paragraphIds))
      .toEqual([['p1', 'p2'], ['p3']]);
  });

  it('appends a trailing remainder under 350 characters', () => {
    const article: ExtractedArticle = { title: 'x', paragraphs: [
      { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(350) },
      { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(100) },
    ] };
    expect(createLengthBasedQuizUnits(article)[0]?.groups[0]?.paragraphIds).toEqual(['p1', 'p2']);
  });

  it('early-splits when the current partition has at least 250 chars before a paragraph over 350 chars', () => {
    const article: ExtractedArticle = { title: 'x', paragraphs: [
      { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(250) },
      { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(351) },
    ] };
    expect(createLengthBasedQuizUnits(article)[0]?.groups.map((group) => group.paragraphIds))
      .toEqual([['p1'], ['p2']]);
  });

  it('does not early-split when the current partition is under 250 chars', () => {
    const article: ExtractedArticle = { title: 'x', paragraphs: [
      { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(249) },
      { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(351) },
    ] };
    expect(createLengthBasedQuizUnits(article)[0]?.groups.map((group) => group.paragraphIds))
      .toEqual([['p1', 'p2']]);
  });

  it('does not early-split for a next paragraph of exactly 350 chars', () => {
    const article: ExtractedArticle = { title: 'x', paragraphs: [
      { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(250) },
      { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(350) },
    ] };
    expect(createLengthBasedQuizUnits(article)[0]?.groups.map((group) => group.paragraphIds))
      .toEqual([['p1', 'p2']]);
  });

  it('keeps an under-350-character section in one unit and filters non-quiz-worthy paragraphs', () => {
    const article: ExtractedArticle = { title: 'x', paragraphs: [
      { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(200) },
      { id: 'short', sectionId: '0', sectionHeading: 'Lead', text: 'tiny' },
      { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(100) },
    ] };
    expect(createLengthBasedQuizUnits(article)[0]?.groups).toEqual([
      { paragraphIds: ['p1', 'p2'], quizWorthy: true },
    ]);
  });
});
