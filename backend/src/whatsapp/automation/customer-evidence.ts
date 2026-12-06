import { z } from 'zod';
import { commercialDraftSchema } from './commercial-agent.schemas';

type Draft = z.infer<typeof commercialDraftSchema>;
const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export function isTextSupported(
  value: string,
  previous: string | undefined,
  message: string,
): boolean {
  return (
    value === previous ||
    ` ${normalize(message)} `.includes(` ${normalize(value)} `)
  );
}

/** Extracted personal data must be traceable to this message or previously saved data. */
export function unverifiedCustomerFields(
  data: Draft,
  previous: Draft,
  message: string,
): Array<'name' | 'surname' | 'phone' | 'email'> {
  const missing: Array<'name' | 'surname' | 'phone' | 'email'> = [];
  for (const field of ['name', 'surname', 'phone', 'email'] as const) {
    const value = data.customer?.[field];
    if (!value || value === previous.customer?.[field]) continue;
    const present =
      field === 'phone'
        ? message.replace(/\D/g, '').includes(value.replace(/\D/g, ''))
        : isTextSupported(value, previous.customer?.[field], message);
    if (!present) missing.push(field);
  }
  return missing;
}
