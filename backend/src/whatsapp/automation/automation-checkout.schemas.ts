import { z } from 'zod';
import { quoteInputSchema } from '../../shipping/shipping.schemas';

export const automationQuoteSchema = quoteInputSchema
  .omit({
    conversation_id: true,
    cash_on_delivery: true,
    items: true,
  })
  .extend({
    source_message_id: z.number().int().positive(),
    items: z
      .array(
        z
          .object({
            product_id: z.uuid(),
            variant_id: z.string().min(1),
            quantity: z.number().int().min(1).max(100),
          })
          .strict(),
      )
      .min(1)
      .max(20),
  })
  .strict();

export const automationSubmitSchema = z
  .object({
    quote_id: z.uuid(),
    confirmation_message_id: z.number().int().positive(),
  })
  .strict();

export type AutomationQuoteInput = z.infer<typeof automationQuoteSchema>;
