import { Injectable, Logger } from '@nestjs/common';
import { ShippingService } from '../../shipping/shipping.service';
import { DropiGeographyService } from '../../shipping/dropi-geography.service';

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function asksAboutDestination(text: string): boolean {
  const input = normalize(text);
  return (
    /\b(cobertura|(?:envios?|entregas?|despachos?|envian|entregan|despachan|llegan|enviar|hacen llegar) (?:a|hasta|en|para))\b/.test(
      input,
    ) ||
    /\b(?:a|en|hasta) .+ (?:hacen|tienen|realizan) (?:envios|entregas)\b/.test(
      input,
    )
  );
}

@Injectable()
export class CommercialDestinationService {
  private readonly logger = new Logger(CommercialDestinationService.name);
  constructor(
    private readonly shipping: ShippingService,
    private readonly geography: DropiGeographyService,
  ) {}

  async check(text: string): Promise<string> {
    try {
      const departments = (await this.shipping.departments()).filter(
        (d) => d.country_id === 1,
      );
      const input = ` ${normalize(text)} `;
      const mentioned = departments.filter((d) =>
        input.includes(` ${normalize(d.name)} `),
      );
      if (mentioned.length > 1)
        return '¿Para cuál ciudad y departamento quieres consultar el envío? Podemos revisar un destino a la vez.';
      const cities = (await this.geography.citiesMentionedIn(text)).filter(
        (c) => departments.some((d) => d.id === c.department_id),
      );
      const matches = cities.filter(
        (c) => !mentioned.length || c.department_id === mentioned[0].id,
      );
      if (matches.length > 1) {
        return `Encontré varias ciudades con ese nombre. ¿A cuál te refieres?\n${matches
          .slice(0, 6)
          .map(
            (c) =>
              `• ${c.name}, ${departments.find((d) => d.id === c.department_id)?.name}`,
          )
          .join('\n')}`;
      }
      if (matches.length === 1) {
        const city = matches[0];
        const department = departments.find(
          (d) => d.id === city.department_id,
        )!;
        const place = (value: string) =>
          value
            .toLocaleLowerCase('es-CO')
            .replace(/(^|\s)\S/g, (letter) =>
              letter.toLocaleUpperCase('es-CO'),
            );
        const destination = `${place(city.name)} - ${place(department.name)}`;
        return `¡Podemos realizar tu envío a *${destination}*! 📍\n\nTu compra tiene *envío gratis y pago totalmente contraentrega*. Al preparar el pedido confirmaremos la transportadora disponible para llevarlo hasta allí.\n\n¿Continuamos con tu compra?`;
      }
      if (cities.length && mentioned.length)
        return `La ciudad que mencionas no coincide con el departamento de ${mentioned[0].name}.\n\n¿Me confirmas la ciudad y el departamento para revisar correctamente tu envío?`;
      if (mentioned.length)
        return `Para revisar tu envío a ${mentioned[0].name}, me falta identificar la ciudad o el municipio.\n\n¿A cuál sería la entrega?`;
      return 'Todavía no encontré una coincidencia para ese destino.\n\n¿Me confirmas el nombre de la ciudad o municipio y el departamento? Así puedo revisar si contamos con entrega allí.';
    } catch (error) {
      this.logger.warn(
        `Destination lookup failed: ${error instanceof Error ? error.name : 'unknown error'}`,
      );
      return 'La consulta de envíos no está disponible en este momento. Necesito verificar tu destino antes de confirmarte si podemos entregar allí.';
    }
  }
}
