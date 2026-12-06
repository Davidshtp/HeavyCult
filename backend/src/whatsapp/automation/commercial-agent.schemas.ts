import { z } from 'zod';
import { automationQuoteSchema } from './automation-checkout.schemas';

export const commercialDraftSchema = automationQuoteSchema
  .omit({ source_message_id: true })
  .partial()
  .extend({
    customer: automationQuoteSchema.shape.customer.partial().optional(),
    prices_confirmed: z.boolean().optional(),
    selected_product_id: z.uuid().optional(),
    selected_variant_id: z.string().max(100).optional(),
    selected_variant_evidence: z.string().trim().min(1).max(200).optional(),
    selected_quantity: z.number().int().min(1).max(100).optional(),
    department_name: z.string().trim().min(2).max(120).optional(),
  })
  .strict();

export const commercialTextReplySchema = z
  .object({
    type: z.literal('reply'),
    text: z.string().trim().min(1).max(3500),
    image_product_ids: z.array(z.uuid()).max(0).default([]),
    focus_product_id: z.uuid().optional(),
  })
  .strict();

export const commercialActionSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('save_order_details'),
      customer_name: z
        .string()
        .min(1)
        .max(100)
        .nullable()
        .describe(
          'Todos los nombres de pila indicados por el cliente, incluidos segundos nombres. Conserva completo el valor del campo nombre.',
        ),
      customer_surname: z
        .string()
        .min(1)
        .max(100)
        .nullable()
        .describe(
          'Todos los apellidos indicados por el cliente. No incluyas segundos nombres ni cambies la separacion entre nombre y apellido proporcionada.',
        ),
      phone: z
        .string()
        .regex(/^\+?\d{7,15}$/)
        .nullable(),
      quantity: z.number().int().min(1).max(100).nullable(),
      department_name: z.string().min(2).max(120).nullable(),
      city_name: z.string().min(2).max(120).nullable(),
      address: z.string().min(8).max(200).nullable(),
      variant_label: z.string().min(1).max(100).nullable(),
      variant_evidence: z.string().min(1).max(200).nullable(),
      accepts_displayed_price: z.boolean().nullable(),
    })
    .strict(),
  z
    .object({
      type: z.literal('select_tool'),
      intent: z.string().trim().min(1).max(240).optional(),
      tool: z.enum([
        'reply',
        'send_images',
        'begin_checkout',
        'search',
        'product',
        'knowledge',
        'browse',
        'destination',
        'remember',
        'save_order_details',
        'departments',
        'cities',
        'quote',
      ]),
    })
    .strict(),
  z
    .object({
      type: z.literal('send_images'),
      product_ids: z.array(z.uuid()).min(1).max(2),
      text: z.string().trim().min(1).max(1500),
    })
    .strict(),
  z
    .object({ type: z.literal('begin_checkout'), product_id: z.uuid() })
    .strict(),
  z
    .object({
      type: z.literal('reply'),
      text: z.string().trim().min(1).max(3500),
      image_product_ids: z.array(z.uuid()).max(2).default([]),
      focus_product_id: z.uuid().optional(),
    })
    .strict(),
  z
    .object({ type: z.literal('search'), term: z.string().trim().max(120) })
    .strict(),
  z.object({ type: z.literal('product'), product_id: z.uuid() }).strict(),
  z
    .object({
      type: z.literal('knowledge'),
      product_id: z.uuid(),
      section: z.enum(['description', 'warranty']),
      offset: z.number().int().min(0).default(0),
    })
    .strict(),
  z
    .object({
      type: z.literal('destination'),
      city: z.string().trim().min(2).max(120),
      department: z.string().trim().max(120).optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('browse'),
      offset: z.number().int().min(0).default(0),
    })
    .strict(),
  z
    .object({
      type: z.literal('recommend'),
      product_ids: z.array(z.uuid()).min(1).max(3),
    })
    .strict(),
  z
    .object({ type: z.literal('remember'), data: commercialDraftSchema })
    .strict(),
  z.object({ type: z.literal('departments') }).strict(),
  z
    .object({
      type: z.literal('cities'),
      department_id: z.number().int().positive(),
      city_name: z.string().trim().min(2).max(120).optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('quote'),
      input: automationQuoteSchema.omit({ source_message_id: true }),
    })
    .strict(),
  z.object({ type: z.literal('handoff') }).strict(),
]);
export const commercialTurnSchema = z
  .object({ message_id: z.number().int().positive() })
  .strict();
export const commercialActionInputSchema = commercialTurnSchema
  .extend({
    step: z.number().int().min(1).max(16),
    action: commercialActionSchema,
  })
  .strict();
export type CommercialAction = z.infer<typeof commercialActionSchema>;
