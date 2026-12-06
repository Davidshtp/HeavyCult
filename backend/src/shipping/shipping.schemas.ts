import { z } from 'zod';
import { externalId, money } from '../dropi/dropi-result';

export const citySchema = z.object({
  id: externalId,
  department_id: externalId,
  name: z.string(),
  cod_dane: z.string().nullish(),
  zip_code: z.string().nullish(),
});
export const departmentSchema = z.object({
  id: externalId,
  country_id: externalId,
  name: z.string(),
  department_code: z.string().nullish(),
});
export const carrierSchema = z.object({ id: externalId, name: z.string() });
export const quoteInputSchema = z
  .object({
    conversation_id: z.number().int().positive().optional(),
    customer: z
      .object({
        name: z.string().trim().min(1).max(100),
        surname: z.string().trim().min(1).max(100),
        phone: z.string().regex(/^\+?\d{7,15}$/),
        email: z.email().optional(),
      })
      .strict(),
    address: z.string().trim().min(8).max(200),
    city_name: z.string().trim().min(2).max(120),
    city_id: externalId,
    department_id: externalId.optional(),
    cash_on_delivery: z.boolean(),
    prices_confirmed: z.literal(true),
    items: z
      .array(
        z
          .object({
            product_id: z.uuid(),
            variant_id: z.string().min(1),
            quantity: z.number().int().min(1).max(100),
            price: money,
          })
          .strict(),
      )
      .min(1)
      .max(20),
  })
  .strict();
export type QuoteInput = z.infer<typeof quoteInputSchema>;
export const quoteResultSchema = z
  .object({
    currency: z.string().regex(/^[A-Z]{3}$/),
    carriers: z.array(
      z
        .object({
          carrier: z.string(),
          shipping_cost: z
            .union([z.number(), z.string().regex(/^\d+(\.\d{1,2})?$/)])
            .transform(Number)
            .pipe(money)
            .nullable(),
          error: z.string().nullish(),
          service: z.unknown().optional(),
          insurance: z.unknown().optional(),
          trajectory: z.unknown().optional(),
        })
        .passthrough(),
    ),
  })
  .passthrough();
export interface PreparedOrder {
  name: string;
  surname: string;
  phone: string;
  client_email?: string;
  dir: string;
  city: string;
  state: string;
  rate_type: string;
  products: {
    id: number;
    variation_id?: number;
    quantity: number;
    price: number;
  }[];
}
export interface StoredQuote {
  automation?: {
    source_message_id: number;
    confirmation_text: string;
    customer_summary: string;
    carrier_id: number | null;
  };
  order: PreparedOrder;
  input: QuoteInput;
  subtotal: number;
  currency: string;
  product_cost: number | null;
  dropi_commission: number | null;
  carriers: { id: number; name: string; shipping_cost: number }[];
}
