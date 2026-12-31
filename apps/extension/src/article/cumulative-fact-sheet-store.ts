import type { factSheetSchema } from '../ai/schemas/fact-sheet';
import type { z } from 'zod';
export type FactSheet = z.infer<typeof factSheetSchema>;
export type CumulativeFactSheetEntry = { partitionId: string; factSheet: FactSheet };
export function createCumulativeFactSheetStore() {
  const sheets = new Map<string, FactSheet>();
  return {
    add(partitionId: string, sheet: FactSheet) {
      if (sheets.has(partitionId)) return false;
      sheets.set(partitionId, sheet);
      return true;
    },
    list() {
      return [...sheets.entries()].map(([partitionId, factSheet]) => ({ partitionId, factSheet }));
    },
  };
}
