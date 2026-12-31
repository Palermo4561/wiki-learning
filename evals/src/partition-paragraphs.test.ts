import { describe, expect, it } from 'vitest';
import { createLengthBasedQuizUnits } from '../../apps/extension/src/article/length-quiz-units';
import type { ExtractedArticle } from '../../apps/extension/src/article/extract-paragraphs';

describe('createLengthBasedQuizUnits', () => {
  it('continues accumulation from 499 until the next paragraph reaches the target', () => {
    const article: ExtractedArticle = {
      title: 'Example',
      paragraphs: [
        { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(499) },
        { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(400) },
      ],
    };
    expect(
      createLengthBasedQuizUnits(article)[0]?.groups.map((group) => group.paragraphIds),
    ).toEqual([['p1', 'p2']]);
  });

  it('merges a trailing remainder below 400 characters and splits at 400', () => {
    const article: ExtractedArticle = {
      title: 'x',
      paragraphs: [
        { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(500) },
        { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(399) },
        { id: 'p3', sectionId: '0', sectionHeading: 'Lead', text: 'c'.repeat(500) },
        { id: 'p4', sectionId: '0', sectionHeading: 'Lead', text: 'd'.repeat(400) },
      ],
    };
    expect(
      createLengthBasedQuizUnits(article)[0]?.groups.map((group) => group.paragraphIds),
    ).toEqual([['p1'], ['p2', 'p3'], ['p4']]);
  });

  it('early-splits at 300 chars before a paragraph over 1100 chars', () => {
    const article: ExtractedArticle = {
      title: 'x',
      paragraphs: [
        { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(300) },
        { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(1101) },
      ],
    };
    expect(
      createLengthBasedQuizUnits(article)[0]?.groups.map((group) => group.paragraphIds),
    ).toEqual([['p1'], ['p2']]);
  });

  it('does not early-split when the current partition is under 300 chars', () => {
    const article: ExtractedArticle = {
      title: 'x',
      paragraphs: [
        { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(299) },
        { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(1101) },
      ],
    };
    expect(
      createLengthBasedQuizUnits(article)[0]?.groups.map((group) => group.paragraphIds),
    ).toEqual([['p1', 'p2']]);
  });

  it('does not early-split for a next paragraph of exactly 1100 chars', () => {
    const article: ExtractedArticle = {
      title: 'x',
      paragraphs: [
        { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(300) },
        { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(1100) },
      ],
    };
    expect(
      createLengthBasedQuizUnits(article)[0]?.groups.map((group) => group.paragraphIds),
    ).toEqual([['p1', 'p2']]);
  });

  it('keeps an under-500-character section in one unit and filters non-quiz-worthy paragraphs', () => {
    const article: ExtractedArticle = {
      title: 'x',
      paragraphs: [
        { id: 'p1', sectionId: '0', sectionHeading: 'Lead', text: 'a'.repeat(300) },
        { id: 'short', sectionId: '0', sectionHeading: 'Lead', text: 'tiny' },
        { id: 'p2', sectionId: '0', sectionHeading: 'Lead', text: 'b'.repeat(150) },
      ],
    };
    expect(createLengthBasedQuizUnits(article)[0]?.groups).toEqual([
      { paragraphIds: ['p1', 'p2'], quizWorthy: true },
    ]);
  });
});
