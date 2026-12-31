import { describe, expect, it } from 'vitest';
import { createCumulativeFactSheetStore } from '../../apps/extension/src/article/cumulative-fact-sheet-store';

describe('cumulative fact-sheet store', () => {
  it('retains explicitly added, nonconsecutive partitions and rejects duplicate partition IDs', () => {
    const store = createCumulativeFactSheetStore();
    const first = { facts: [{ statement: 'Fact one.', sourceParagraphIds: ['p1'] }] };
    const third = { facts: [{ statement: 'Fact three.', sourceParagraphIds: ['p3'] }] };
    expect(store.add('p1', first)).toBe(true);
    expect(store.add('p3', third)).toBe(true);
    expect(store.add('p1', first)).toBe(false);
    expect(store.list()).toEqual([
      { partitionId: 'p1', factSheet: first },
      { partitionId: 'p3', factSheet: third },
    ]);
  });
});
