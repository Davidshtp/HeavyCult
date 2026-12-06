import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RolUsuario } from '../user/entity/usuario.entity';
import { money, parseInput } from '../dropi/dropi-result';
import { CatalogService } from './catalog.service';

@Controller('catalog')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}
  @Get('explore') explore(@Query() query: Record<string, unknown>) {
    return this.catalog.searchRemote(query);
  }
  @Post('imports') import(@Body() body: unknown) {
    const input = parseInput(
      z
        .object({
          selection_id: z.uuid(),
          ids: z.array(z.number().int().positive()).min(1).max(100),
        })
        .strict(),
      body,
    );
    return this.catalog.importSelection(input.selection_id, [
      ...new Set(input.ids),
    ]);
  }
  @Get('products') list(@Query() query: Record<string, unknown>) {
    return this.catalog.list(query);
  }
  @Get('products/:id') get(@Param('id') id: string) {
    return this.catalog.obtener(id);
  }
  @Post('products/:id/refresh-source') refresh(@Param('id') id: string) {
    return this.catalog.refreshSource(id);
  }
  @Patch('products/:id') patch(@Param('id') id: string, @Body() body: unknown) {
    const input = parseInput(
      z
        .object({
          titulo: z.string().trim().min(1).max(255).optional(),
          descripcion_html: z.string().max(200000).optional(),
          tipo: z.string().max(255).optional(),
          tags: z.array(z.string().max(120)).max(50).optional(),
          estado: z.enum(['ACTIVE', 'ARCHIVED', 'DRAFT']).optional(),
        })
        .strict(),
      body,
    );
    return this.catalog.edit(id, (product) => ({ ...product, ...input }));
  }
  @Patch('products/:id/garantia') warranty(
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const input = parseInput(
      z.object({ garantia: z.string().max(60000) }).strict(),
      body,
    );
    return this.catalog.edit(id, (product) => ({ ...product, ...input }));
  }
  @Patch('products/:id/variantes') variants(
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const input = parseInput(
      z
        .object({
          variantes: z
            .array(
              z
                .object({ id_variante: z.string().min(1), precio: money })
                .strict(),
            )
            .min(1)
            .max(250),
        })
        .strict(),
      body,
    );
    return this.catalog.edit(id, (product) => {
      if (
        input.variantes.some(
          (variant) =>
            !product.variantes.some(
              (local) => local.id_variante === variant.id_variante,
            ),
        )
      )
        throw new BadRequestException('Variante ajena al producto.');
      return {
        ...product,
        variantes: product.variantes.map((variant) => ({
          ...variant,
          ...input.variantes.find(
            (change) => change.id_variante === variant.id_variante,
          ),
        })),
      };
    });
  }
  @Post('products/:id/imagenes') image(
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const input = parseInput(
      z
        .object({
          data_url: z.string().max(5_000_000),
          alt: z.string().max(512).nullish(),
        })
        .strict(),
      body,
    );
    return this.catalog.addImage(id, input.data_url, input.alt ?? undefined);
  }
  @Patch('products/:id/imagenes/orden') reorder(
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const input = parseInput(
      z.object({ ids: z.array(z.string()).max(50) }).strict(),
      body,
    );
    return this.catalog.edit(id, (product) => {
      if (
        new Set(input.ids).size !== product.imagenes.length ||
        input.ids.length !== product.imagenes.length ||
        input.ids.some(
          (imageId) => !product.imagenes.some((image) => image.id === imageId),
        )
      )
        throw new BadRequestException(
          'El orden debe incluir todas las imágenes una sola vez.',
        );
      return {
        ...product,
        imagenes: input.ids.map((imageId) =>
          product.imagenes.find((image) => image.id === imageId)!,
        ),
      };
    });
  }
  @Delete('products/:id/imagenes/:imageId') removeImage(
    @Param('id') id: string,
    @Param('imageId') imageId: string,
  ) {
    return this.catalog.edit(id, (product) => ({
      ...product,
      imagenes: product.imagenes.filter((image) => image.id !== imageId),
    }));
  }
  @Delete('products/:id') archive(@Param('id') id: string) {
    return this.catalog.edit(id, (product) => ({
      ...product,
      estado: 'ARCHIVED',
    }));
  }
}
