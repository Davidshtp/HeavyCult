import { z } from 'zod';
import { normalizeCatalogText } from '../../catalog/catalog-search';
import { ShippingService } from '../../shipping/shipping.service';
import { DropiGeographyService } from '../../shipping/dropi-geography.service';
import { commercialDraftSchema } from './commercial-agent.schemas';

export async function resolveDraftDestination(
  input: z.infer<typeof commercialDraftSchema>,
  shipping: ShippingService,
  geography: DropiGeographyService,
) {
  const draft = { ...input };
  // Identifiers are resolved from official geography, never supplied by the model.
  delete draft.city_id;
  delete draft.department_id;
  if (!draft.department_name || !draft.city_name)
    return { draft, unavailable: false };
  try {
    const departments = (await shipping.departments()).filter(
      (d) =>
        d.country_id === 1 &&
        normalizeCatalogText(d.name) ===
          normalizeCatalogText(draft.department_name!),
    );
    if (departments.length !== 1) {
      delete draft.department_name;
      return { draft, unavailable: false };
    }
    const department = departments[0];
    const cities = (await geography.citiesByDepartment(department.id)).filter(
      (c) =>
        normalizeCatalogText(c.name) === normalizeCatalogText(draft.city_name!),
    );
    if (cities.length !== 1) {
      delete draft.city_name;
      return { draft, unavailable: false };
    }
    draft.department_id = department.id;
    draft.department_name = department.name;
    draft.city_id = cities[0].id;
    draft.city_name = cities[0].name;
    return { draft, unavailable: false };
  } catch {
    return { draft, unavailable: true };
  }
}
