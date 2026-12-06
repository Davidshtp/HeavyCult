import type { LocalProduct } from '../../catalog/catalog.service';
import {
  normalizeCatalogText,
  isCatalogOverviewQuery,
} from '../../catalog/catalog-search';

const money = (amount: number) =>
  `$${new Intl.NumberFormat('es-CO').format(amount)} COP`;
const price = (product: LocalProduct) =>
  product.precio_min === product.precio_max
    ? money(product.precio_min)
    : `desde ${money(product.precio_min)} hasta ${money(product.precio_max)}, según la variante`;

export function catalogRecommendations(products: LocalProduct[]): string {
  return `Estas opciones de nuestro catálogo pueden interesarte:\n${products.map((product) => `• ${product.titulo}: ${price(product)}`).join('\n')}\nEnvío gratis y pago contraentrega. ¿De cuál te gustaría conocer más detalles?`;
}

/** Resolve factual catalog requests without asking the language model to invent a lookup. */
export function commercialCatalogReply(
  text: string,
  matches: LocalProduct[],
  previous: LocalProduct[],
  lastReply: string,
): { text: string; images: string[] } | null {
  const query = normalizeCatalogText(text);
  const available = matches.filter((p) => p.estado === 'ACTIVE');
  if (isCatalogOverviewQuery(text)) {
    if (!available.length) return null;
    return {
      text: `Estas son algunas opciones de nuestro catálogo:\n${available.map((p) => `• ${p.titulo}: ${price(p)}`).join('\n')}\nEnvío gratis y pago contraentrega. ¿Cuál te interesa?`,
      images: [],
    };
  }
  const photos =
    /\b(foto|fotos|imagen|imagenes)\b/.test(query) ||
    (/^(si|si porfavor|si por favor|claro|por favor|dale)$/.test(query) &&
      /\b(foto|fotos|imagen|imagenes)\b/.test(normalizeCatalogText(lastReply)));
  const asksPrice = /\b(precio|cuesta|vale|valor)\b/.test(query);
  const photoSubject = query
    .split(' ')
    .filter(
      (word) =>
        !new Set(
          'hola oye claro si porfavor por favor gracias muchas me nos te puedes puede podrias podria regalas regalar regalame regalarme enviame enviarme enviar envias mandame mandarme mandar mandas pasame pasarme pasar pasas muestras muestrame mostrar ver quiero quisiera gustaria necesito deseo fotos foto imagen imagenes del de el la los las un una producto productos este esta estos estas ese esa esos esas ellos ellas suyo su sus como luce verlo verla verlos verlas mejor'.split(
            ' ',
          ),
        ).has(word),
    );
  const contextualPhotos = photos && photoSubject.length === 0;
  // Editorial questions must reach the model, not the canned price response.
  if (
    /\b(informacion|detalles|garantia|funciona|compatible|compatibilidad|incluye|bateria|material|cuidados)\b/.test(
      query,
    )
  )
    return null;
  if (!photos && !asksPrice) return null;
  if (
    !available.length &&
    !contextualPhotos &&
    !/^(si|si porfavor|si por favor|claro|por favor|dale|que precio tiene|cual es el precio|cuanto cuesta|cuanto vale|su precio|el precio|precio|fotos|imagenes|mandame fotos|enviame fotos|muestrame fotos|quiero fotos|quiero ver fotos|fotos del producto)$/.test(
      query,
    )
  )
    return null;
  const candidates = contextualPhotos
    ? previous.filter((p) => p.estado === 'ACTIVE')
    : available.length
      ? available
      : previous.filter((p) => p.estado === 'ACTIVE');
  if (!candidates.length)
    return contextualPhotos
      ? {
          text: '¡Claro! ¿De cuál producto te gustaría ver las fotos?',
          images: [],
        }
      : null;
  // A model number must match exactly; fuzzy search is only a list of alternatives.
  const numbers = query.match(/\b\d+\b/g) ?? [];
  const exactModels = candidates.filter((p) =>
    numbers.every((n) => normalizeCatalogText(p.titulo).split(' ').includes(n)),
  );
  if (numbers.length && !exactModels.length)
    return {
      text: `No encontré ese modelo exacto en nuestro catálogo. Sí tenemos estas alternativas:\n${candidates.map((p) => `• ${p.titulo}: ${price(p)}`).join('\n')}\n¿Te interesa alguna?`,
      images: [],
    };
  const products = numbers.length ? exactModels : candidates;
  if (products.length !== 1)
    return {
      text: `¿Cuál de estos productos te interesa?\n${products.map((p) => `• ${p.titulo}: ${price(p)}`).join('\n')}`,
      images: [],
    };
  const product = products[0];
  const images = photos
    ? [
        ...new Set([
          ...product.imagenes.map((image) => image.url),
          ...(product.url_imagen ? [product.url_imagen] : []),
        ]),
      ].filter((url) => url.startsWith('https://'))
    : [];
  return {
    text:
      photos && !asksPrice
        ? images.length
          ? `¡Claro! Aquí tienes las fotos de *${product.titulo}* para que puedas verlo con más detalle. 📸`
          : `Por ahora no tengo fotos disponibles de *${product.titulo}*. Puedo ayudarte con la información que necesites sobre el producto.`
        : `${product.titulo}: ${price(product)}. Envío gratis y pago contraentrega.${photos ? (images.length ? ' Aquí tienes sus fotos.' : ' Por ahora no tiene fotos disponibles en nuestro catálogo.') : ''}`,
    images,
  };
}
