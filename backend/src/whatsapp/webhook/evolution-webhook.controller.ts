import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Param,
  ParseIntPipe,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { SkipThrottle } from '@nestjs/throttler';
import { N8N_AUTOMATION_SECRET } from '../../config/constants';
import { ContactosService } from '../contactos/contactos.service';
import { ActualizarContactoDto } from '../contactos/dto/actualizar-contacto.dto';
import { ActualizarAutomatizacionDto } from './dto/actualizar-automatizacion.dto';
import { BuscarCatalogoDto } from './dto/buscar-catalogo.dto';
import { EnviarAutomatizacionDto } from './dto/enviar-automatizacion.dto';
import { EnviarMediaAutomatizacionDto } from './dto/enviar-media-automatizacion.dto';
import { ConversacionesService } from '../conversaciones/conversaciones.service';
import { MensajesService } from '../mensajes/mensajes.service';
import { CatalogService } from '../../catalog/catalog.service';
import type { ProductoInteresConversacion } from '../core/contexto-comercial';
import { WebhookService } from './webhook.service';
import { AUTOMATION_SALES_POLICY } from '../automation/automation-sales-policy';
import { ModoConversacion } from '../entity/whatsapp.enums';
import { serializeAutomationProduct } from '../automation/automation-product.serializer';

@Controller('whatsapp/webhooks')
export class EvolutionWebhookController {
  constructor(
    private readonly webhookService: WebhookService,
    private readonly conversacionesService: ConversacionesService,
    private readonly contactosService: ContactosService,
    private readonly mensajesService: MensajesService,
    private readonly configService: ConfigService,
    private readonly catalogoService: CatalogService,
  ) {}

  @Post('evolution')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle()
  async recibir(
    @Body() payload: unknown,
    @Headers('authorization') authorization?: string,
    @Headers('x-webhook-secret') webhookSecret?: string,
  ) {
    await this.webhookService.recibir(payload, authorization ?? webhookSecret);
    return { ok: true };
  }

  @Post('n8n/conversaciones/:id/contexto')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle()
  async actualizarDesdeN8n(
    @Param('id', ParseIntPipe) idConversacion: number,
    @Body() dto: ActualizarAutomatizacionDto,
    @Headers('x-heavycult-timestamp') timestamp?: string,
    @Headers('x-heavycult-signature') firma?: string,
    @Headers('x-heavycult-automation-secret') secretoDirecto?: string,
  ) {
    this.validarAutenticacion(dto, timestamp, firma, secretoDirecto);
    if (!dto.etapa && !dto.contexto_comercial && !dto.contacto) {
      throw new BadRequestException('La actualización no contiene cambios.');
    }

    const conversacion =
      await this.conversacionesService.obtener(idConversacion);
    if (conversacion.modo !== ModoConversacion.IA) {
      throw new BadRequestException('La conversación no está en modo IA.');
    }
    if (dto.contacto) {
      await this.contactosService.actualizar(
        conversacion.contacto.id_contacto,
        this.normalizarContacto(dto.contacto),
      );
    }

    const contextoComercial = dto.contexto_comercial
      ? await this.normalizarContexto(dto.contexto_comercial)
      : undefined;

    return {
      ok: true,
      conversacion:
        await this.conversacionesService.actualizarDesdeAutomatizacion(
          idConversacion,
          { etapa: dto.etapa, contexto_comercial: contextoComercial },
        ),
    };
  }

  @Post('n8n/conversaciones/:id/responder')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle()
  async responderDesdeN8n(
    @Param('id', ParseIntPipe) idConversacion: number,
    @Body() dto: EnviarAutomatizacionDto,
    @Headers('x-heavycult-automation-secret') secretoDirecto?: string,
  ) {
    this.validarSecretoDirecto(secretoDirecto);
    return {
      ok: true,
      mensajes: await this.mensajesService.enviarAutomatizado(
        idConversacion,
        dto.respuesta_cliente,
        dto.imagenes,
      ),
    };
  }

  @Post('n8n/conversaciones/:id/imagen')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle()
  async enviarImagenDesdeN8n(
    @Param('id', ParseIntPipe) idConversacion: number,
    @Body() dto: EnviarMediaAutomatizacionDto,
    @Headers('x-heavycult-automation-secret') secretoDirecto?: string,
  ) {
    this.validarSecretoDirecto(secretoDirecto);
    return {
      ok: true,
      mensaje: await this.mensajesService.enviarMediaAutomatizado(
        idConversacion,
        dto.media_url,
        dto.caption,
      ),
    };
  }

  @Post('n8n/catalogo/buscar')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle()
  async buscarCatalogoDesdeN8n(
    @Body() dto: BuscarCatalogoDto,
    @Headers('x-heavycult-automation-secret') secretoDirecto?: string,
  ) {
    this.validarSecretoDirecto(secretoDirecto);
    const resultado = await this.catalogoService.buscarParaAutomatizacion(
      dto.termino,
      dto.limite,
    );

    return {
      ok: true,
      coincidencia_exacta: resultado.coincidencia_exacta,
      politica_comercial: AUTOMATION_SALES_POLICY,
      productos: resultado.productos.map(serializeAutomationProduct),
    };
  }

  private async normalizarContexto(
    contexto: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const contextoNormalizado = { ...contexto };
    if (contexto.producto_interes !== undefined) {
      contextoNormalizado.producto_interes =
        await this.normalizarProductoInteres(contexto.producto_interes);
    }
    contextoNormalizado.ultima_actualizacion_por = 'IA';
    contextoNormalizado.ultima_actualizacion_at = new Date().toISOString();
    return contextoNormalizado;
  }

  private async normalizarProductoInteres(
    entrada: unknown,
  ): Promise<ProductoInteresConversacion | null> {
    if (entrada === null) return null;
    if (!this.esObjeto(entrada) || typeof entrada.id !== 'string') {
      throw new BadRequestException(
        'producto_interes debe incluir el ID local del producto.',
      );
    }

    const resultado = await this.catalogoService.obtener(entrada.id.trim());
    if (!resultado.ok || !resultado.producto) {
      throw new BadRequestException(
        resultado.mensaje ||
          'El producto de interés no existe en el cat�logo local.',
      );
    }

    if (resultado.producto.estado !== 'ACTIVE') {
      throw new BadRequestException(
        'El producto no está activo para la venta.',
      );
    }

    const varianteId =
      typeof entrada.variante_id === 'string'
        ? entrada.variante_id.trim()
        : null;
    const variante = varianteId
      ? resultado.producto.variantes.find(
          (item) => item.id_variante === varianteId,
        )
      : null;
    if (varianteId && !variante) {
      throw new BadRequestException(
        'La variante indicada no pertenece al producto del cat�logo local.',
      );
    }

    return {
      id: resultado.producto.id_producto,
      variante_id: variante?.id_variante ?? null,
      titulo: resultado.producto.titulo,
      variante: variante?.titulo ?? null,
      precio: variante?.precio ?? resultado.producto.precio_min,
      moneda: resultado.producto.currency,
      imagen_url: resultado.producto.url_imagen,
      stock: variante?.stock ?? resultado.producto.stock,
    };
  }

  private esObjeto(valor: unknown): valor is Record<string, unknown> {
    return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
  }

  private validarAutenticacion(
    payload: ActualizarAutomatizacionDto,
    timestamp: string | undefined,
    firma: string | undefined,
    secretoDirecto: string | undefined,
  ): void {
    const secreto = this.configService.get<string>(N8N_AUTOMATION_SECRET);
    if (!secreto) {
      throw new UnauthorizedException('Firma de automatización ausente.');
    }

    if (secretoDirecto) {
      const esperado = Buffer.from(secreto);
      const recibido = Buffer.from(secretoDirecto.trim());
      if (
        recibido.length === esperado.length &&
        timingSafeEqual(recibido, esperado)
      ) {
        return;
      }
      throw new UnauthorizedException('Secreto de automatización inválido.');
    }
    if (!timestamp || !firma) {
      throw new UnauthorizedException('Firma de automatización ausente.');
    }
    const tiempo = Number(timestamp);
    if (!Number.isInteger(tiempo) || Math.abs(Date.now() - tiempo) > 300_000) {
      throw new UnauthorizedException('Firma de automatización expirada.');
    }
    const esperado = createHmac('sha256', secreto)
      .update(`${timestamp}.${JSON.stringify(payload)}`)
      .digest('hex');
    const recibido = firma.replace(/^sha256=/, '');
    const esperadoBuffer = Buffer.from(esperado, 'hex');
    const recibidoBuffer = Buffer.from(recibido, 'hex');
    if (
      recibidoBuffer.length !== esperadoBuffer.length ||
      !timingSafeEqual(recibidoBuffer, esperadoBuffer)
    ) {
      throw new UnauthorizedException('Firma de automatización inválida.');
    }
  }

  private validarSecretoDirecto(secretoDirecto: string | undefined): void {
    const secreto = this.configService.get<string>(N8N_AUTOMATION_SECRET);
    if (!secreto || !secretoDirecto) {
      throw new UnauthorizedException('Secreto de automatización ausente.');
    }
    const esperado = Buffer.from(secreto);
    const recibido = Buffer.from(secretoDirecto.trim());
    if (
      recibido.length !== esperado.length ||
      !timingSafeEqual(recibido, esperado)
    ) {
      throw new UnauthorizedException('Secreto de automatización inválido.');
    }
  }

  private normalizarContacto(
    datos: Record<string, unknown>,
  ): ActualizarContactoDto {
    const permitidos = [
      'nombre',
      'apellido',
      'email',
      'documento',
      'direccion',
      'departamento_id',
      'municipio_id',
      'notas',
    ] as const;
    const resultado: ActualizarContactoDto = {};
    for (const campo of permitidos) {
      const valor = datos[campo];
      if (valor === undefined || valor === null || valor === '') continue;
      if (typeof valor !== 'string' || valor.length > 2000) {
        throw new BadRequestException(
          `El campo de contacto ${campo} no es válido.`,
        );
      }
      const valorLimpio = valor.trim();
      if (
        (campo === 'departamento_id' && !/^\d{2}$/.test(valorLimpio)) ||
        (campo === 'municipio_id' && !/^\d{5}$/.test(valorLimpio))
      ) {
        throw new BadRequestException(
          `El campo de contacto ${campo} no es válido.`,
        );
      }
      resultado[campo] = valorLimpio;
    }
    if (
      resultado.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resultado.email)
    ) {
      throw new BadRequestException('El correo del contacto no es válido.');
    }
    return resultado;
  }
}
