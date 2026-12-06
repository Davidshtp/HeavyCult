import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { decode } from '@toon-format/toon';

export function parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success)
    throw new BadRequestException(
      parsed.error.issues.map(
        (issue) => `${issue.path.join('.')}: ${issue.message}`,
      ),
    );
  return parsed.data;
}

export function normalizeResult(result: unknown, allowError = false): unknown {
  const envelope = z
    .object({
      isError: z.boolean().optional(),
      structuredContent: z.unknown().optional(),
      content: z
        .array(z.object({ type: z.string(), text: z.string().optional() }))
        .optional(),
    })
    .parse(result);
  if (envelope.isError && !allowError)
    throw new BadGatewayException(
      'Dropi rechazó la operación. Revisa los datos o vuelve a consultar.',
    );
  if (envelope.structuredContent !== undefined)
    return envelope.structuredContent;
  const text = envelope.content
    ?.filter((part) => part.type === 'text')
    .map((part) => part.text ?? '')
    .join('\n');
  if ((text?.length ?? 0) > 10_000_000)
    throw new BadGatewayException(
      'La respuesta de Dropi excedió el tamaño permitido. Reduce la página consultada.',
    );
  try {
    return JSON.parse(text ?? '') as unknown;
  } catch {
    try {
      return decode(text ?? '', { strict: true });
    } catch {
      if (envelope.isError && allowError && text?.trim()) return text.trim();
      throw new BadGatewayException(
        'Dropi devolvió un formato no estructurado. No se procesaron datos incompletos.',
      );
    }
  }
}

export const externalId = z.coerce
  .number()
  .int()
  .positive()
  .max(Number.MAX_SAFE_INTEGER);
export const money = z
  .number()
  .finite()
  .nonnegative()
  .max(1_000_000_000)
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.00001,
    'Máximo dos decimales',
  );
export const remoteProductSchema = z
  .object({
    id: externalId,
    name: z.string().min(1),
    sku: z.string().nullish(),
    sale_price: z.coerce.number().nonnegative().nullish(),
    suggested_price: z.coerce.number().nonnegative().nullish(),
    stock: z.coerce.number().nonnegative().nullish(),
    supplier_id: externalId.nullish(),
    categories: z.array(z.string()).optional().default([]),
    gallery: z
      .array(z.object({ urlS3: z.string().url() }))
      .optional()
      .default([]),
    variations: z
      .array(
        z
          .object({
            id: externalId,
            attributes: z
              .array(
                z.object({
                  name: z.string(),
                  value: z.union([z.string(), z.number()]).transform(String),
                }),
              )
              .optional()
              .default([]),
            suggested_price: z.coerce.number().nonnegative().nullish(),
            stock: z.coerce.number().nonnegative().nullish(),
            sale_price: z.coerce.number().nonnegative().nullish(),
            sku: z.string().nullish(),
          })
          .passthrough(),
      )
      .optional()
      .default([]),
  })
  .passthrough();
export const remoteProductsSchema = z.object({
  items: z.array(remoteProductSchema),
  currency: z.string().regex(/^[A-Z]{3}$/),
});
export type RemoteProduct = z.infer<typeof remoteProductSchema>;

export function parseRemote<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success)
    throw new BadGatewayException(
      'La respuesta de Dropi no coincide con el contrato esperado. No se guardaron datos incompletos.',
    );
  return parsed.data;
}
