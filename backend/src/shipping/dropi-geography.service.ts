import { BadGatewayException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DropiService } from '../dropi/dropi.service';
import { parseRemote } from '../dropi/dropi-result';
import { citySchema } from './shipping.schemas';

type City = z.infer<typeof citySchema>;
const citiesPageSchema = z
  .object({
    items: z.array(citySchema),
    count: z.number().int().nonnegative(),
  })
  .refine((page) => page.count === page.items.length);

@Injectable()
export class DropiGeographyService {
  private cache: { cities: City[]; expires: number } | undefined;
  private loading: Promise<City[]> | undefined;

  constructor(private readonly dropi: DropiService) {}

  async citiesByDepartment(departmentId: number): Promise<City[]> {
    const cities = await this.allCities();
    return cities.filter((city) => city.department_id === departmentId);
  }

  async citiesMentionedIn(text: string): Promise<City[]> {
    const normalize = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
    const input = ` ${normalize(text)} `;
    const matches = (await this.allCities()).filter((city) =>
      input.includes(` ${normalize(city.name)} `),
    );
    // Prefer San Jose del Guaviare over an overlapping San Jose, for example.
    return matches.filter(
      (city) =>
        !matches.some(
          (other) =>
            normalize(other.name) !== normalize(city.name) &&
            ` ${normalize(other.name)} `.includes(` ${normalize(city.name)} `),
        ),
    );
  }

  private async allCities(): Promise<City[]> {
    if (this.cache && this.cache.expires > Date.now()) return this.cache.cities;
    if (this.loading) return this.loading;
    this.loading = this.fetchCities();
    try {
      const cities = await this.loading;
      this.cache = { cities, expires: Date.now() + 60 * 60_000 };
      return cities;
    } finally {
      this.loading = undefined;
    }
  }

  private async fetchCities(): Promise<City[]> {
    // MCP has no list_cities/department filter and rejects empty searches.
    // Its documented substring search also matches numeric IDs. Every city ID
    // contains a digit, so the union of 0..9 covers the catalog without guessing
    // DANE prefixes (Bogota, for example, belongs to Cundinamarca in Dropi).
    const cities = new Map<number, City>();
    for (const digit of '0123456789') {
      const page = parseRemote(
        citiesPageSchema,
        await this.dropi.call('search_cities', { name: digit }),
      );
      for (const city of page.items) cities.set(city.id, city);
    }
    if (!cities.size)
      throw new BadGatewayException(
        'Dropi no devolvió su catálogo de ciudades.',
      );
    return [...cities.values()].sort((a, b) =>
      a.name.localeCompare(b.name, 'es'),
    );
  }
}
