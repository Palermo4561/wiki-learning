import { z } from 'zod';

export const factSheetSchema = z
  .object({
    facts: z
      .array(
        z
          .object({
            statement: z.string().trim().min(1).max(600),
            sourceParagraphIds: z.array(z.string().trim().min(1).max(100)).min(1).max(10),
          })
          .strict(),
      )
      .min(1)
      .max(40),
  })
  .strict();

export function createFactSheetConstraint(
  allowedParagraphIds: readonly string[],
): Record<string, unknown> {
  return {
    type: 'object',
    properties: {
      facts: {
        type: 'array',
        minItems: 1,
        maxItems: 40,
        items: {
          type: 'object',
          properties: {
            statement: { type: 'string' },
            sourceParagraphIds: {
              type: 'array',
              minItems: 1,
              maxItems: 10,
              items: { type: 'string', enum: [...allowedParagraphIds] },
            },
          },
          required: ['statement', 'sourceParagraphIds'],
          additionalProperties: false,
        },
      },
    },
    required: ['facts'],
    additionalProperties: false,
  };
}

export function validateFactSheetForParagraphIds(value: unknown, allowedIds: readonly string[]) {
  const parsed = factSheetSchema.safeParse(value);
  if (!parsed.success) return parsed;
  const allowed = new Set(allowedIds);
  const invalid = parsed.data.facts.flatMap((fact) =>
    fact.sourceParagraphIds.filter((id) => !allowed.has(id)),
  );
  if (invalid.length)
    return {
      success: false as const,
      error: new Error(
        'Fact sheet contains unknown paragraph IDs: ' + [...new Set(invalid)].join(', '),
      ),
    };
  return parsed;
}
