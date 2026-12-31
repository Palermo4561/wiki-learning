import { describe, expect, it } from 'vitest';
import {
  PartitionValidationError,
  validatePartitionResult,
} from '../../apps/extension/src/ai/schemas/partition';
import {
  checkPartitionInvariants,
  describePreferredGroupingDifferences,
} from './partition-evaluation';

const expectedIds = ['para-001', 'para-002', 'para-003'];

describe('validatePartitionResult', () => {
  it('accepts ordered contiguous groups that cover every paragraph once', () => {
    const result = {
      groups: [
        { paragraphIds: ['para-001', 'para-002'], quizWorthy: true },
        { paragraphIds: ['para-003'], quizWorthy: false },
      ],
    };

    expect(validatePartitionResult(result, expectedIds)).toEqual(result);
  });

  it('rejects a missing paragraph ID', () => {
    const result = { groups: [{ paragraphIds: ['para-001', 'para-003'], quizWorthy: true }] };

    expect(() => validatePartitionResult(result, expectedIds)).toThrow(PartitionValidationError);
  });

  it('rejects duplicate paragraph IDs', () => {
    const result = {
      groups: [
        { paragraphIds: ['para-001', 'para-002'], quizWorthy: true },
        { paragraphIds: ['para-002', 'para-003'], quizWorthy: true },
      ],
    };

    expect(() => validatePartitionResult(result, expectedIds)).toThrow('more than once');
  });

  it('rejects invented paragraph IDs', () => {
    const result = {
      groups: [{ paragraphIds: ['para-001', 'para-002', 'para-004'], quizWorthy: true }],
    };

    expect(() => validatePartitionResult(result, expectedIds)).toThrow('unknown paragraph ID');
  });

  it('rejects groups that reorder or split non-contiguous paragraphs', () => {
    const result = {
      groups: [
        { paragraphIds: ['para-001', 'para-003'], quizWorthy: true },
        { paragraphIds: ['para-002'], quizWorthy: true },
      ],
    };

    expect(() => validatePartitionResult(result, expectedIds)).toThrow(
      'input order and contiguous groups',
    );
  });

  it('rejects malformed result shapes', () => {
    expect(() =>
      validatePartitionResult({ groups: [{ paragraphIds: ['para-001'] }] }, expectedIds),
    ).toThrow('Invalid partition shape');
  });
});

describe('partition fixture evaluation', () => {
  const invariants = {
    quizWorthyParagraphIds: ['para-001', 'para-002', 'para-003'],
    mustStayTogether: [['para-001', 'para-002']],
  };

  it('accepts a single quiz-worthy group when exact boundaries are only a preference', () => {
    const oneGroup = {
      groups: [{ paragraphIds: ['para-001', 'para-002', 'para-003'], quizWorthy: true }],
    };

    expect(checkPartitionInvariants(oneGroup, invariants)).toEqual([]);
  });

  it('fails when a required quiz-worthy paragraph is marked false', () => {
    const notQuizWorthy = {
      groups: [{ paragraphIds: ['para-001', 'para-002', 'para-003'], quizWorthy: false }],
    };

    expect(checkPartitionInvariants(notQuizWorthy, invariants)).toEqual([
      'Paragraph para-001 is in a group marked not quiz-worthy.',
      'Paragraph para-002 is in a group marked not quiz-worthy.',
      'Paragraph para-003 is in a group marked not quiz-worthy.',
    ]);
  });

  it('fails when paragraphs required to stay together are split across groups', () => {
    const splitPair = {
      groups: [
        { paragraphIds: ['para-001'], quizWorthy: true },
        { paragraphIds: ['para-002', 'para-003'], quizWorthy: true },
      ],
    };

    expect(checkPartitionInvariants(splitPair, invariants)).toEqual([
      'Paragraphs that should stay together were split: para-001, para-002.',
    ]);
  });

  it('reports preferred boundary differences without making them invariant failures', () => {
    const actual = {
      groups: [{ paragraphIds: ['para-001', 'para-002', 'para-003'], quizWorthy: true }],
    };
    const preferred = {
      groups: [
        { paragraphIds: ['para-001'], quizWorthy: true },
        { paragraphIds: ['para-002'], quizWorthy: true },
        { paragraphIds: ['para-003'], quizWorthy: true },
      ],
    };

    expect(describePreferredGroupingDifferences(actual, preferred)).toEqual([
      'Preferred example has 3 groups; this run has 1.',
      'Preferred group 1 is [para-001]; this run has [para-001, para-002, para-003].',
    ]);
  });
});
