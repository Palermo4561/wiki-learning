import { z } from 'zod';

export const partitionResultSchema = z
  .object({
    groups: z
      .array(
        z
          .object({
            paragraphIds: z.array(z.string().min(1)).min(1),
            quizWorthy: z.boolean(),
          })
          .strict(),
      )
      .min(1),
  })
  .strict();

export type PartitionResult = z.infer<typeof partitionResultSchema>;

export const partitionResponseConstraint: Record<string, unknown> = {
  type: 'object',
  properties: {
    groups: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          paragraphIds: { type: 'array', minItems: 1, items: { type: 'string' } },
          quizWorthy: { type: 'boolean' },
        },
        required: ['paragraphIds', 'quizWorthy'],
        additionalProperties: false,
      },
    },
  },
  required: ['groups'],
  additionalProperties: false,
};

export class PartitionValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PartitionValidationError';
  }
}

export function validatePartitionResult(
  value: unknown,
  expectedParagraphIds: readonly string[],
): PartitionResult {
  const parsed = partitionResultSchema.safeParse(value);
  if (!parsed.success) {
    throw new PartitionValidationError(
      `Invalid partition shape: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`,
    );
  }

  if (expectedParagraphIds.length === 0) {
    throw new PartitionValidationError('Expected at least one paragraph ID.');
  }
  if (new Set(expectedParagraphIds).size !== expectedParagraphIds.length) {
    throw new PartitionValidationError('Input paragraph IDs must be unique.');
  }

  const actualParagraphIds = parsed.data.groups.flatMap((group) => group.paragraphIds);
  const expectedSet = new Set(expectedParagraphIds);
  const inventedId = actualParagraphIds.find((id) => !expectedSet.has(id));
  if (inventedId) {
    throw new PartitionValidationError(`Model returned unknown paragraph ID: ${inventedId}.`);
  }
  if (new Set(actualParagraphIds).size !== actualParagraphIds.length) {
    throw new PartitionValidationError('A paragraph ID appears more than once.');
  }
  if (actualParagraphIds.length !== expectedParagraphIds.length) {
    throw new PartitionValidationError('Every input paragraph ID must appear exactly once.');
  }
  if (actualParagraphIds.some((id, index) => id !== expectedParagraphIds[index])) {
    throw new PartitionValidationError(
      'Paragraph IDs must remain in input order and contiguous groups.',
    );
  }

  return parsed.data;
}
