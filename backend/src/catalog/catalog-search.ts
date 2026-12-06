import type { CatalogProduct } from './catalog.types';

const stopWords = new Set(
  'hola quiero quisiera estoy interesado interesada en el la los las un una unos unas de del y o para por con me mi que tienes tienen hay busco buscar producto productos foto fotos imagen imagenes ver mostrar muestrame enviame manda mandame favor'.split(
    ' ',
  ),
);

export function normalizeCatalogText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function isCatalogOverviewQuery(value: string): boolean {
  const normalized = normalizeCatalogText(value).replace(
    /^(hola )?((quisiera|quiero|me gustaria) saber )?/,
    '',
  );
  return /^(que productos (tienen|tienes|hay|tienen disponibles|tienes disponibles)( actualmente)?|catalogo|productos disponibles)$/.test(
    normalized,
  );
}

function tokens(value: string): string[] {
  return normalizeCatalogText(value)
    .split(' ')
    .filter((word) => word && !stopWords.has(word));
}

function distance(left: string, right: string): number {
  let previous = Array.from({ length: right.length + 1 }, (_, i) => i);
  for (let i = 0; i < left.length; i++) {
    const current = [i + 1];
    for (let j = 0; j < right.length; j++) {
      current.push(
        Math.min(
          current[j] + 1,
          previous[j + 1] + 1,
          previous[j] + (left[i] === right[j] ? 0 : 1),
        ),
      );
    }
    previous = current;
  }
  return previous[right.length];
}

function similarity(query: string, word: string): number {
  if (query === word) return 1;
  if (query.length >= 4 && word.startsWith(query)) return 0.9;
  if (query.length < 5 || Math.abs(query.length - word.length) > 2) return 0;
  const edits = distance(query, word);
  return edits <= (query.length >= 8 ? 2 : 1) ? 0.7 : 0;
}

/** Rank real catalog matches; approximate matches are candidates, not a customer selection. */
export function catalogSearchScore(
  product: CatalogProduct,
  query: string,
  description: string,
): number {
  if (isCatalogOverviewQuery(query)) return 1;
  const words = tokens(query);
  if (!words.length) return query.trim() ? 0 : 1;
  const title = tokens(product.titulo);
  const details = tokens(
    [product.categoria, ...product.tags, description].join(' '),
  );
  let matches = 0;
  let score = 0;
  for (const word of words) {
    const titleScore = Math.max(
      0,
      ...title.map((token) => similarity(word, token)),
    );
    const detailScore = details.includes(word) ? 0.3 : 0;
    const best = Math.max(titleScore, detailScore);
    if (best) matches++;
    score += best;
  }
  return matches
    ? score / words.length + (matches === words.length ? 1 : 0)
    : 0;
}
