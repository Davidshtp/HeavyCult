import {
  BadGatewayException,
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { DropiService } from '../dropi/dropi.service';
import { CatalogService } from '../catalog/catalog.service';
import { parseRemote } from '../dropi/dropi-result';
import {
  carrierSchema,
  citySchema,
  departmentSchema,
  quoteResultSchema,
  type QuoteInput,
  type StoredQuote,
} from './shipping.schemas';

/** Read-only reference responses may be bare arrays or an items envelope. */
export function referenceItems<T>(schema: z.ZodType<T>, result: unknown): T[] {
  return parseRemote(
    z.union([
      z.array(schema),
      z.object({ items: z.array(schema) }).transform((value) => value.items),
    ]),
    result,
  );
}

@Injectable()
export class ShippingService {
  constructor(
    private readonly dropi: DropiService,
    private readonly catalog: CatalogService,
    private readonly db: DataSource,
  ) {}
  async cities(name: string) {
    return referenceItems(
      citySchema,
      await this.dropi.call('search_cities', {
        // Dropi's city search does not match accented input (e.g. Bogotá).
        name: name
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .trim()
          .toUpperCase(),
      }),
    );
  }
  async departments() {
    return referenceItems(
      departmentSchema,
      await this.dropi.call('list_departments'),
    );
  }
  async carriers() {
    return referenceItems(
      carrierSchema,
      await this.dropi.call('list_carriers'),
    );
  }
  async quote(input: QuoteInput, userId: number) {
    if (input.conversation_id) {
      const conversations: { id_conversacion: number }[] = await this.db.query(
        'SELECT id_conversacion FROM conversacion WHERE id_conversacion=$1',
        [input.conversation_id],
      );
      if (!conversations[0])
        throw new BadRequestException('La conversación vinculada no existe.');
    }
    const city = (await this.cities(input.city_name)).find(
      (item) => item.id === input.city_id,
    );
    if (!city)
      throw new BadRequestException(
        'Selecciona una ciudad de los resultados oficiales.',
      );
    if (input.department_id && city.department_id !== input.department_id)
      throw new BadRequestException(
        'La ciudad no pertenece al departamento seleccionado.',
      );
    const department = (await this.departments()).find(
      (item) => item.id === city.department_id,
    );
    if (!department)
      throw new BadGatewayException(
        'Dropi no devolvió el departamento del destino.',
      );
    if (department.country_id !== 1)
      throw new BadRequestException(
        'Esta versión admite destinos de Colombia.',
      );
    const products: {
      id: number;
      variation_id?: number;
      quantity: number;
      price: number;
      type: string;
    }[] = [];
    let subtotalCents = 0;
    let costCents: number | null = 0;
    const currencies = new Set<string>();
    for (const item of input.items) {
      const product = await this.catalog.require(item.product_id);
      if (product.estado !== 'ACTIVE')
        throw new BadRequestException(
          'El producto está archivado o en borrador.',
        );
      const variant = product.variantes.find(
        (entry) => entry.id_variante === item.variant_id,
      );
      if (!variant) throw new BadRequestException('Elige una variante válida.');
      currencies.add(product.currency);
      const simple = variant.id_variante.startsWith('simple:');
      if (
        !Number.isSafeInteger(Number(product.id_dropi)) ||
        Number(product.id_dropi) < 1 ||
        (!simple &&
          (!Number.isSafeInteger(Number(variant.id_variante)) ||
            Number(variant.id_variante) < 1))
      )
        throw new BadRequestException(
          'El producto o la variante no tienen una referencia válida de Dropi. Importa nuevamente el producto.',
        );
      products.push({
        id: Number(product.id_dropi),
        ...(simple ? {} : { variation_id: Number(variant.id_variante) }),
        quantity: item.quantity,
        price: item.price,
        type: simple ? 'SIMPLE' : 'VARIABLE',
      });
      subtotalCents += Math.round(item.price * 100) * item.quantity;
      costCents =
        costCents !== null && variant.costo !== null
          ? costCents + Math.round(variant.costo * 100) * item.quantity
          : null;
    }
    // The current ERP supports Colombian delivery. Reject currency drift instead of guessing conversions.
    if (currencies.size !== 1 || !currencies.has('COP'))
      throw new BadRequestException(
        'Esta versión admite pedidos en Colombia y COP.',
      );
    const result = await this.dropi.call('quote_shipping', {
      destination_city: {
        id: city.id,
        dane_code: city.cod_dane || undefined,
        zip_code: city.zip_code ?? null,
      },
      products,
      cash_on_delivery: input.cash_on_delivery,
      direction: input.address,
    });
    // Whole-quote failures are user-facing text, not a malformed carrier list.
    if (typeof result === 'string' && result.trim())
      throw new BadGatewayException(`Dropi: ${result.trim()}`);
    const response = parseRemote(quoteResultSchema, result);
    if (response.currency !== 'COP')
      throw new BadRequestException(
        'La moneda de la cuenta no coincide con COP.',
      );
    const carriers = await this.carriers();
    const options = response.carriers.flatMap((option) => {
      const matches = carriers.filter(
        (carrier) =>
          carrier.name.trim().toLocaleLowerCase() ===
          option.carrier.trim().toLocaleLowerCase(),
      );
      return option.shipping_cost !== null &&
        !option.error &&
        matches.length === 1
        ? [
            {
              id: matches[0].id,
              name: option.carrier,
              shipping_cost: option.shipping_cost,
            },
          ]
        : [];
    });
    const payload: StoredQuote = {
      input,
      subtotal: subtotalCents / 100,
      currency: response.currency,
      product_cost: costCents === null ? null : costCents / 100,
      // The official quote contract has no separate Dropi commission field.
      // Missing commission must never be interpreted as a zero charge.
      dropi_commission: null,
      carriers: options,
      order: {
        name: input.customer.name,
        surname: input.customer.surname,
        phone: input.customer.phone,
        client_email: input.customer.email,
        dir: input.address,
        city: city.name,
        // Dropi's creation endpoint rejects numeric DANE department codes (e.g. 18).
        // Use the official name returned by list_departments, unchanged.
        state: department.name,
        rate_type: input.cash_on_delivery ? 'CON RECAUDO' : 'SIN RECAUDO',
        products: products.map(({ id, variation_id, quantity, price }) => ({
          id,
          variation_id,
          quantity,
          price,
        })),
      },
    };
    const id = randomUUID();
    const expires = new Date(Date.now() + 10 * 60_000);
    await this.db.query(
      'INSERT INTO shipping_quote(id,user_id,payload,result,expires_at) VALUES($1,$2,$3,$4,$5)',
      [id, userId, JSON.stringify(payload), JSON.stringify(response), expires],
    );
    return {
      id,
      expires_at: expires.toISOString(),
      destination: {
        city_id: city.id,
        city_name: city.name,
        department_id: department.id,
        department_name: department.name,
      },
      subtotal: payload.subtotal,
      currency: response.currency,
      product_cost: payload.product_cost,
      dropi_commission: payload.dropi_commission,
      options,
      details: response.carriers,
    };
  }
}
