import { BadGatewayException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DropiService } from './dropi.service';
import { parseInput, parseRemote } from './dropi-result';

const phoneSchema = z
  .string()
  .max(40)
  .transform((phone) => phone.replace(/[\s().-]/g, ''))
  .pipe(
    z.string().regex(/^\+?\d{7,15}$/, 'Ingresa un teléfono de 7 a 15 dígitos.'),
  )
  // The checkout serves Colombia; Dropi recommends the national number.
  .transform((phone) => phone.replace(/^\+?57(\d{10})$/, '$1'));
const profileSchema = z.object({
  buyer_type: z.string(),
  risk_label: z.string(),
  delivery_probability: z.number().finite().min(0).max(100),
  return_probability: z.number().finite().min(0).max(100),
});
const notFoundMessage = 'No se encontró huella digital para ese teléfono';

@Injectable()
export class DropiBuyerProfileService {
  constructor(private readonly dropi: DropiService) {}

  async lookup(input: unknown) {
    const { phone } = parseInput(
      z.object({ phone: phoneSchema }).strict(),
      input,
    );
    const result = await this.dropi.call('get_customer_fingerprint_profile', {
      phone,
    });
    if (typeof result === 'string') {
      if (result.trim().replace(/\.$/, '') === notFoundMessage)
        return { status: 'NOT_FOUND' as const, message: result.trim() };
      throw new BadGatewayException(
        'No fue posible consultar la huella digital en Dropi. Intenta nuevamente.',
      );
    }
    return { status: 'FOUND' as const, ...parseRemote(profileSchema, result) };
  }
}
