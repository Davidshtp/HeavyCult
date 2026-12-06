import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import sanitizeHtml from 'sanitize-html';
import { z } from 'zod';
import { DropiService } from '../dropi/dropi.service';
import {
  parseInput,
  parseRemote,
  remoteProductsSchema,
} from '../dropi/dropi-result';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { mapImportedProduct } from './catalog.mapper';
import type { CatalogProduct } from './catalog.types';
import { catalogSearchScore, normalizeCatalogText } from './catalog-search';

export type LocalProduct = CatalogProduct & {
  currency: string;
  source_updated_at: string;
};
type ProductRow = { content: LocalProduct; source: unknown; version: number };

@Injectable()
export class CatalogService {
  constructor(
    private readonly db: DataSource,
    private readonly dropi: DropiService,
    private readonly images: CloudinaryService,
  ) {}
  async searchRemote(query: Record<string, unknown>) {
    const args = parseInput(
      z.object({
        search: z.string().trim().max(80).optional(),
        start_data: z.coerce.number().int().min(0).default(0),
        page_size: z.coerce.number().int().min(1).max(100).default(20),
        category: z.string().max(120).optional(),
      }),
      query,
    );
    const result = parseRemote(
      remoteProductsSchema,
      await this.dropi.call('list_products', { ...args, get_stock: true }),
    );
    const id = randomUUID();
    await this.db.query(
      'DELETE FROM dropi_product_selection WHERE expires_at < now()',
    );
    await this.db.query(
      "INSERT INTO dropi_product_selection(id,payload,expires_at) VALUES($1,$2,now()+interval '15 minutes')",
      [id, JSON.stringify(result)],
    );
    return {
      ...result,
      selection_id: id,
      next_offset: result.items.length
        ? args.start_data + args.page_size
        : null,
    };
  }
  async importSelection(selectionId: string, ids: number[]) {
    const rows: { payload: unknown }[] = await this.db.query(
      'SELECT payload FROM dropi_product_selection WHERE id=$1 AND expires_at>now()',
      [selectionId],
    );
    if (!rows[0])
      throw new BadRequestException(
        'La selección expiró. Busca los productos nuevamente.',
      );
    const source = parseRemote(remoteProductsSchema, rows[0].payload);
    if (source.currency !== 'COP')
      throw new BadRequestException(
        'El catálogo local está configurado para Colombia y COP. Conecta la cuenta correspondiente.',
      );
    const selected = ids.map((id) => {
      const product = source.items.find((item) => item.id === id);
      if (!product)
        throw new BadRequestException(
          'El producto no pertenece a la selección consultada.',
        );
      return product;
    });
    return this.db.transaction(async (manager) => {
      const products: LocalProduct[] = [];
      for (const item of selected) {
        const content = mapImportedProduct(item, source.currency);
        await manager.query(
          'INSERT INTO catalog_product(id,external_id,content,source) VALUES($1,$2,$3,$4) ON CONFLICT(external_id) DO NOTHING',
          [
            content.id_producto,
            item.id,
            JSON.stringify(content),
            JSON.stringify(item),
          ],
        );
        const existing: ProductRow[] = await manager.query(
          'SELECT content FROM catalog_product WHERE external_id=$1',
          [item.id],
        );
        products.push(existing[0].content);
      }
      return { ok: true, productos: products };
    });
  }
  async list(query: Record<string, unknown>) {
    const input = parseInput(
      z.object({
        buscar: z.string().max(120).default(''),
        pagina: z.coerce.number().int().positive().default(1),
        por_pagina: z.coerce.number().int().min(1).max(100).default(25),
        proveedor: z.string().optional(),
        sin_stock: z.enum(['true', 'false']).optional(),
        estado: z.string().optional(),
        orden: z
          .enum(['titulo', 'precio', 'stock', 'creado', 'variantes'])
          .default('titulo'),
        direccion: z.enum(['asc', 'desc']).default('asc'),
      }),
      query,
    );
    const rows: ProductRow[] = await this.db.query(
      'SELECT content,version FROM catalog_product ORDER BY created_at DESC',
    );
    const all = rows.map((row) => ({ ...row.content, version: row.version }));
    const filtered = all.filter(
      (product) =>
        (!input.estado || product.estado === input.estado) &&
        product.titulo
          .toLocaleLowerCase()
          .includes(input.buscar.toLocaleLowerCase()) &&
        (!input.proveedor || product.proveedor === input.proveedor) &&
        (input.sin_stock !== 'true' || product.stock === 0),
    );
    const direction = input.direccion === 'asc' ? 1 : -1;
    filtered.sort(
      (a, b) =>
        direction *
        (input.orden === 'precio'
          ? a.precio_min - b.precio_min
          : input.orden === 'stock'
            ? a.stock - b.stock
            : input.orden === 'variantes'
              ? a.variantes.length - b.variantes.length
              : input.orden === 'creado'
                ? a.creado.localeCompare(b.creado)
                : a.titulo.localeCompare(b.titulo)),
    );
    const pages = Math.max(1, Math.ceil(filtered.length / input.por_pagina));
    const page = Math.min(input.pagina, pages);
    const variants = all.flatMap((product) => product.variantes);
    return {
      productos: filtered.slice(
        (page - 1) * input.por_pagina,
        page * input.por_pagina,
      ),
      pagina: page,
      por_pagina: input.por_pagina,
      total: filtered.length,
      total_paginas: pages,
      total_variantes: variants.length,
      resumen: {
        productos: all.length,
        variantes: variants.length,
        variantes_sin_stock: variants.filter((variant) => variant.stock === 0)
          .length,
        unidades: variants.reduce((sum, variant) => sum + variant.stock, 0),
        proveedores: [
          ...new Set(
            all.flatMap((product) =>
              product.proveedor ? [product.proveedor] : [],
            ),
          ),
        ],
      },
    };
  }
  async obtener(id: string) {
    parseInput(z.uuid(), id);
    const rows: ProductRow[] = await this.db.query(
      'SELECT content,version FROM catalog_product WHERE id=$1',
      [id],
    );
    return rows[0]
      ? {
          ok: true,
          mensaje: '',
          producto: { ...rows[0].content, version: rows[0].version },
        }
      : {
          ok: false,
          mensaje: 'El producto no existe en el catálogo local.',
          producto: null,
        };
  }
  async require(id: string): Promise<LocalProduct> {
    const result = await this.obtener(id);
    if (!result.producto) throw new NotFoundException(result.mensaje);
    return result.producto;
  }
  async refreshSource(id: string) {
    const local = await this.require(id);
    const rows: { source: { name: string } }[] = await this.db.query(
      'SELECT source FROM catalog_product WHERE id=$1',
      [id],
    );
    // Dropi has no documented get_product(id): search the original name and compare exact IDs.
    for (let offset = 0; offset < 500; offset += 100) {
      const remote = parseRemote(
        remoteProductsSchema,
        await this.dropi.call('list_products', {
          search: rows[0].source.name,
          start_data: offset,
          page_size: 100,
          get_stock: true,
        }),
      );
      const found = remote.items.find(
        (product) => String(product.id) === local.id_dropi,
      );
      if (found) {
        const fresh = mapImportedProduct(found, remote.currency);
        if (fresh.currency !== local.currency)
          throw new BadRequestException(
            'La moneda cambió. Revisa la cuenta conectada antes de sincronizar.',
          );
        return this.edit(
          id,
          (current) => ({
            ...current,
            source_updated_at: fresh.source_updated_at,
            costo_min: fresh.costo_min,
            stock: fresh.stock,
            variantes: fresh.variantes.map((variant) => {
              const previous = current.variantes.find(
                (item) => item.id_variante === variant.id_variante,
              );
              return previous
                ? { ...variant, precio: previous.precio }
                : variant;
            }),
          }),
          found,
        );
      }
      if (!remote.items.length) break;
    }
    throw new BadRequestException(
      'No se pudo verificar el producto en la búsqueda de Dropi. Se conservan los datos anteriores; no se consideran stock actual.',
    );
  }
  async edit(
    id: string,
    change: (product: LocalProduct) => LocalProduct,
    source?: unknown,
  ) {
    parseInput(z.uuid(), id);
    return this.db.transaction(async (manager) => {
      const rows: ProductRow[] = await manager.query(
        'SELECT content,version FROM catalog_product WHERE id=$1 FOR UPDATE',
        [id],
      );
      if (!rows[0]) throw new NotFoundException('Producto no encontrado.');
      const product = change(rows[0].content);
      product.descripcion_html = sanitizeHtml(product.descripcion_html);
      product.precio_min = Math.min(
        ...product.variantes.map((variant) => variant.precio),
      );
      product.precio_max = Math.max(
        ...product.variantes.map((variant) => variant.precio),
      );
      product.url_imagen = product.imagenes[0]?.url ?? null;
      await manager.query(
        'UPDATE catalog_product SET content=$2,source=COALESCE($3::jsonb,source),version=version+1,updated_at=now() WHERE id=$1',
        [
          id,
          JSON.stringify(product),
          source === undefined ? null : JSON.stringify(source),
        ],
      );
      return { ok: true, mensaje: 'Cambios guardados en HeavyCult.' };
    });
  }
  async addImage(id: string, dataUrl: string, alt?: string) {
    await this.require(id);
    const image = await this.images.subirImagenProducto(dataUrl);
    return this.edit(id, (product) => ({
      ...product,
      imagenes: [
        ...product.imagenes,
        {
          id: randomUUID(),
          url: image.url_imagen,
          alt: alt ?? null,
          ancho: null,
          alto: null,
          estado: 'READY',
        },
      ],
    }));
  }
  async buscarParaAutomatizacion(term: string, limit = 5) {
    const rows: ProductRow[] = await this.db.query(
      "SELECT content,version FROM catalog_product WHERE content->>'estado'='ACTIVE'",
    );
    const products = rows.map((row) => ({
      ...row.content,
      version: row.version,
    }));
    const ranked = products
      .map((product) => ({
        product,
        score: catalogSearchScore(
          product,
          term,
          sanitizeHtml(product.descripcion_html, {
            allowedTags: [],
            allowedAttributes: {},
          }),
        ),
      }))
      .filter((item) => item.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score || a.product.titulo.localeCompare(b.product.titulo),
      );
    const matches = ranked
      .slice(0, Math.min(5, Math.max(1, limit)))
      .map((item) => item.product);
    return {
      productos: matches,
      coincidencia_exacta: matches.some(
        (product) =>
          normalizeCatalogText(product.titulo) === normalizeCatalogText(term),
      ),
    };
  }

  async directorioParaAutomatizacion(offset = 0) {
    const rows: ProductRow[] = await this.db.query(
      "SELECT content,version FROM catalog_product WHERE content->>'estado'='ACTIVE' ORDER BY id",
    );
    const page = rows.slice(offset, offset + 8);
    return {
      total: rows.length,
      next_offset:
        offset + page.length < rows.length ? offset + page.length : null,
      products: page.map(({ content: product }) => ({
        id: product.id_producto,
        title: product.titulo,
        category: product.categoria,
        tags: product.tags,
        description: sanitizeHtml(product.descripcion_html, {
          allowedTags: [],
          allowedAttributes: {},
        }).slice(0, 600),
        price_min: product.precio_min,
        price_max: product.precio_max,
        currency: product.currency,
        has_images: !!product.url_imagen || product.imagenes.length > 0,
      })),
    };
  }
}
