import type { PartitionResult } from '../../apps/extension/src/ai/schemas/partition';

export interface PartitionReferenceInvariants {
  quizWorthyParagraphIds: readonly string[];
  mustStayTogether: readonly (readonly string[])[];
}

export function checkPartitionInvariants(
  actual: PartitionResult,
  invariants: PartitionReferenceInvariants,
): string[] {
  const failures: string[] = [];
  const groupForParagraph = new Map<string, { index: number; quizWorthy: boolean }>();
  actual.groups.forEach((group, index) => {
    for (const paragraphId of group.paragraphIds) {
      groupForParagraph.set(paragraphId, { index, quizWorthy: group.quizWorthy });
    }
  });

  for (const paragraphId of invariants.quizWorthyParagraphIds) {
    const group = groupForParagraph.get(paragraphId);
    if (!group) {
      failures.push(`Expected quiz-worthy paragraph ${paragraphId} is missing.`);
    } else if (!group.quizWorthy) {
      failures.push(`Paragraph ${paragraphId} is in a group marked not quiz-worthy.`);
    }
  }

  for (const requiredGroup of invariants.mustStayTogether) {
    const locations = requiredGroup.map((paragraphId) => groupForParagraph.get(paragraphId));
    if (locations.some((location) => !location)) {
      failures.push(`Required together paragraph IDs are missing: ${requiredGroup.join(', ')}.`);
      continue;
    }

    if (new Set(locations.map((location) => location!.index)).size !== 1) {
      failures.push(
        `Paragraphs that should stay together were split: ${requiredGroup.join(', ')}.`,
      );
    }
  }

  return failures;
}

export function describePreferredGroupingDifferences(
  actual: PartitionResult,
  preferred: PartitionResult,
): string[] {
  const differences: string[] = [];
  if (actual.groups.length !== preferred.groups.length) {
    differences.push(
      `Preferred example has ${preferred.groups.length} groups; this run has ${actual.groups.length}.`,
    );
  }

  const groupCount = Math.max(actual.groups.length, preferred.groups.length);
  for (let index = 0; index < groupCount; index += 1) {
    const actualGroup = actual.groups[index];
    const preferredGroup = preferred.groups[index];
    if (!actualGroup || !preferredGroup) continue;

    if (JSON.stringify(actualGroup.paragraphIds) !== JSON.stringify(preferredGroup.paragraphIds)) {
      differences.push(
        `Preferred group ${index + 1} is [${preferredGroup.paragraphIds.join(', ')}]; this run has [${actualGroup.paragraphIds.join(', ')}].`,
      );
    }
    if (actualGroup.quizWorthy !== preferredGroup.quizWorthy) {
      differences.push(
        `Preferred group ${index + 1} quizWorthy is ${preferredGroup.quizWorthy}; this run has ${actualGroup.quizWorthy}.`,
      );
    }
  }

  return differences;
}
