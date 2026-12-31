import type { LengthPartitionOptions } from '../../apps/extension/src/article/length-quiz-units';
import type { ExtractedArticle } from '../../apps/extension/src/article/extract-paragraphs';
import { exactLorem } from './lorem';

export interface BoundaryCase {
  id: string;
  title: string;
  explanation: string;
  paragraphs: number[];
}
const positive = (value: number) => Math.max(1, value);

export function buildBoundaryCases(o: LengthPartitionOptions): BoundaryCase[] {
  const {
    targetMinimum: t,
    remainderThreshold: r,
    earlySplitCurrentMinimum: c,
    earlySplitNextThreshold: n,
  } = o;
  const halves = (sum: number) => [
    Math.max(1, Math.floor(sum / 2)),
    Math.max(1, sum - Math.floor(sum / 2)),
  ];
  return [
    {
      id: 'target',
      title: 'Target minimum',
      explanation:
        'Below target continues accumulating; at target finalizes when enough remainder follows.',
      paragraphs: [positive(t - 1), 1, t, r],
    },
    {
      id: 'single-rem',
      title: 'Single paragraph remainder',
      explanation:
        'Compare a trailing paragraph just below and exactly at the remainder threshold.',
      paragraphs: [t, positive(r - 1), t, r],
    },
    {
      id: 'multi-rem',
      title: 'Two paragraph remainder sum',
      explanation: 'The remainder check sums all trailing eligible paragraphs.',
      paragraphs: [t, ...halves(r - 1), t, ...halves(r)],
    },
    {
      id: 'current-min',
      title: 'Early split current minimum',
      explanation:
        'A long next paragraph splits only when current length reaches the configured minimum.',
      paragraphs: [positive(c - 1), n + 1, c, n + 1],
    },
    {
      id: 'accumulated-current',
      title: 'Accumulated early split minimum',
      explanation:
        'Two paragraphs can reach the early-split minimum before the oversized paragraph.',
      paragraphs: [...halves(c - 1), n + 1, ...halves(c), n + 1],
    },
    {
      id: 'next-threshold',
      title: 'Early split next threshold',
      explanation: 'The next paragraph threshold is strict: equal does not early-split; +1 does.',
      paragraphs: [c, n, c, n + 1],
    },
    {
      id: 'interaction',
      title: 'Early split and remainder interaction',
      explanation: `Oversized paragraph is ${n + 1 < r ? 'below' : 'at or above'} the remainder threshold, so compare early split with remainder behavior.`,
      paragraphs: [c, n + 1],
    },
    {
      id: 'oversized',
      title: 'Single oversized paragraph',
      explanation: 'A paragraph stays intact; only its boundary with a trailing remainder changes.',
      paragraphs: [t * 2, positive(r - 1), t * 2, r],
    },
    {
      id: 'short-total',
      title: 'Short section total',
      explanation: 'A section whose eligible total is below target remains one partition.',
      paragraphs: halves(t - 1),
    },
  ];
}

export function toArticle(test: BoundaryCase): ExtractedArticle {
  let index = 0;
  return {
    title: test.title,
    paragraphs: test.paragraphs.map((length) => ({
      id: `p${++index}`,
      sectionId: '0',
      sectionHeading: test.title,
      text: exactLorem(length),
    })),
  };
}
