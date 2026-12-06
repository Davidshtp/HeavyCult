import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ContactosService } from '../contactos/contactos.service';
import { CloudinaryService } from '../../cloudinary/cloudinary.service';
import type { MensajeEntranteNormalizado } from '../proveedores/evolution/evolution.mapper';
import { InstanciasService } from '../instancias/instancias.service';
import { Conversacion } from '../entity/conversacion.entity';
import {
  DireccionMensaje,
  EstadoConversacion,
  EstadoMensaje,
  ModoConversacion,
  OrigenMensaje,
  TipoMensaje,
} from '../entity/whatsapp.enums';
import type {
  MensajeCitado,
  SolicitudEnvioMedia,
} from '../core/whatsapp-provider.interface';
import { Mensaje } from '../entity/mensaje.entity';
import { WhatsappGateway } from '../realtime/whatsapp.gateway';
import {
  serializarMensaje,
  type MensajeSerializado,
} from '../conversaciones/conversacion.serializer';

const LIMITE_MENSAJES = 50;
const LIMITE_MEDIA_BYTES = 15 * 1024 * 1024;
const TIPOS_MEDIA_PERMITIDOS = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'audio/ogg',
  'audio/mpeg',
  'audio/wav',
  'video/mp4',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const RANGO_ESTADO: Record<EstadoMensaje, number> = {
  [EstadoMensaje.PENDIENTE]: 0,
  [EstadoMensaje.FALLIDO]: 0,
  [EstadoMensaje.ENVIADO]: 1,
  [EstadoMensaje.ENTREGADO]: 2,
  [EstadoMensaje.LEIDO]: 3,
};

export interface PaginaMensajes {
  mensajes: MensajeSerializado[];
  tiene_mas: boolean;
  siguiente_antes_de: number | null;
}

@Injectable()
export class MensajesService {
  private readonly logger = new Logger(MensajesService.name);
  constructor(
    @InjectRepository(Mensaje)
    private readonly mensajeRepository: Repository<Mensaje>,
    @InjectRepository(Conversacion)
    private readonly conversacionRepository: Repository<Conversacion>,
    private readonly contactosService: ContactosService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly instanciasService: InstanciasService,
    private readonly gateway: WhatsappGateway,
  ) {}

  async registrarEntrante(
    conversacion: Conversacion,
    mensaje: MensajeEntranteNormalizado,
  ): Promise<Mensaje | null> {
    const existente = await this.mensajeRepository.findOne({
      where: {
        id_instancia: conversacion.id_instancia,
        wa_message_id: mensaje.idExterno,
      },
    });
    if (existente) return null;

    let mediaUrl: string | null = null;
    const mediaFuente = mensaje.mediaData ?? mensaje.mediaUrl;
    if (
      mediaFuente &&
      mensaje.mediaMimeType &&
      (mensaje.tipo === TipoMensaje.IMAGEN ||
        mensaje.tipo === TipoMensaje.AUDIO ||
        mensaje.tipo === TipoMensaje.VIDEO ||
        mensaje.tipo === TipoMensaje.DOCUMENTO)
    ) {
      const subida = await this.cloudinaryService.subirMediaWhatsapp(
        mediaFuente,
        mensaje.tipo,
        mensaje.mediaMimeType,
      );
      mediaUrl = subida.url_imagen;
      this.logger.log(
        `Multimedia entrante ${mensaje.tipo} subida a Cloudinary para la conversación ${conversacion.id_conversacion}.`,
      );
    }

    const metadata = await this.normalizarMetadataEntrante(
      conversacion.id_conversacion,
      mensaje.metadata,
    );

    const entidad = this.mensajeRepository.create({
      id_conversacion: conversacion.id_conversacion,
      id_instancia: conversacion.id_instancia,
      wa_message_id: mensaje.idExterno,
      direccion: mensaje.fromMe
        ? DireccionMensaje.SALIENTE
        : DireccionMensaje.ENTRANTE,
      origen: mensaje.fromMe ? OrigenMensaje.AGENTE : OrigenMensaje.CLIENTE,
      tipo: mensaje.tipo,
      contenido: mensaje.contenido,
      media_url: mediaUrl,
      estado: EstadoMensaje.ENVIADO,
      metadata: {
        ...(metadata ?? {}),
        ...(mensaje.mediaMimeType ? { mime_type: mensaje.mediaMimeType } : {}),
        ...(mensaje.mediaFileName
          ? { nombre_archivo: mensaje.mediaFileName }
          : {}),
      },
      fecha_creacion: mensaje.timestamp,
    });

    try {
      return await this.mensajeRepository.save(entidad);
    } catch (error) {
      const duplicado = await this.mensajeRepository.findOne({
        where: {
          id_instancia: conversacion.id_instancia,
          wa_message_id: mensaje.idExterno,
        },
      });
      if (duplicado) return null;
      throw error;
    }
  }

  private async normalizarMetadataEntrante(
    idConversacion: number,
    metadata: Record<string, unknown> | null,
  ): Promise<Record<string, unknown> | null> {
    if (!metadata) return null;

    const idCitado =
      typeof metadata.mensaje_citado === 'string'
        ? metadata.mensaje_citado
        : null;
    if (!idCitado) return metadata;

    const citado = await this.mensajeRepository.findOne({
      where: {
        id_conversacion: idConversacion,
        wa_message_id: idCitado,
      },
    });
    const contenidoDirecto =
      typeof metadata.responder_a_contenido_directo === 'string'
        ? metadata.responder_a_contenido_directo
        : null;
    const mediaDirecta =
      typeof metadata.responder_a_media_url_directo === 'string'
        ? metadata.responder_a_media_url_directo
        : null;
    const tipoDirecto =
      typeof metadata.responder_a_tipo_directo === 'string'
        ? metadata.responder_a_tipo_directo
        : null;

    return {
      ...metadata,
      responder_a: idCitado,
      responder_a_contenido:
        citado?.contenido ??
        contenidoDirecto ??
        `[${(citado?.tipo ?? tipoDirecto ?? 'TEXTO').toLowerCase()}]`,
      responder_a_es_entrante: citado
        ? citado.direccion === DireccionMensaje.ENTRANTE
        : undefined,
      responder_a_media_url: citado?.media_url ?? mediaDirecta,
      responder_a_tipo: citado?.tipo ?? tipoDirecto,
    };
  }

  async enviar(
    idConversacion: number,
    contenido: string,
    idUsuario: number,
    responderA?: string,
  ): Promise<MensajeSerializado> {
    const conversacion = await this.conversacionRepository.findOne({
      where: { id_conversacion: idConversacion },
    });
    if (!conversacion) {
      throw new NotFoundException('La conversación no existe.');
    }

    if (conversacion.estado === EstadoConversacion.CERRADA) {
      throw new BadRequestException(
        'La conversación está cerrada. Reábrela antes de responder.',
      );
    }

    const texto = contenido.trim();
    if (!texto) {
      throw new BadRequestException('El mensaje no puede estar vacío.');
    }

    const contacto = await this.contactosService.obtener(
      conversacion.id_contacto,
    );
    const envio = await this.instanciasService.prepararEnvio(
      conversacion.id_instancia,
    );
    const citado = await this.obtenerMensajeCitado(
      conversacion.id_conversacion,
      responderA,
      [contacto.nombre, contacto.apellido].filter(Boolean).join(' ').trim() ||
        null,
    );

    const entidad = this.mensajeRepository.create({
      id_conversacion: conversacion.id_conversacion,
      id_instancia: conversacion.id_instancia,
      wa_message_id: null,
      direccion: DireccionMensaje.SALIENTE,
      origen: OrigenMensaje.AGENTE,
      tipo: TipoMensaje.TEXTO,
      contenido: texto,
      media_url: null,
      estado: EstadoMensaje.PENDIENTE,
      metadata: {
        id_usuario: idUsuario,
        ...(citado
          ? {
              responder_a: citado.id,
              responder_a_contenido: citado.texto,
              responder_a_es_entrante: !citado.fromMe,
              responder_a_nombre: citado.nombreCliente,
              responder_a_media_url: citado.mediaUrl,
              responder_a_tipo: citado.tipo,
            }
          : {}),
      },
    });
    await this.mensajeRepository.save(entidad);

    try {
      const resultado = await this.instanciasService.enviarTexto(
        envio,
        contacto.telefono_e164,
        texto,
        citado,
      );
      entidad.wa_message_id = resultado.idExterno;
      entidad.estado = resultado.estado;
      await this.mensajeRepository.save(entidad);

      if (resultado.estado === EstadoMensaje.FALLIDO) {
        throw new Error('Evolution no devolvió el identificador del mensaje.');
      }
    } catch {
      entidad.estado = EstadoMensaje.FALLIDO;
      entidad.metadata = {
        ...(entidad.metadata ?? {}),
        error: 'No se pudo entregar el mensaje al proveedor.',
      };
      await this.mensajeRepository.save(entidad);
      this.emitirMensaje(entidad);
      throw new BadGatewayException(
        'No se pudo enviar el mensaje por WhatsApp. Verifica la conexión de la instancia.',
      );
    }

    await this.conversacionRepository.update(conversacion.id_conversacion, {
      modo: ModoConversacion.HUMANO,
      ultimo_mensaje_at: entidad.fecha_creacion,
    });

    this.emitirMensaje(entidad);
    this.emitirConversacion(conversacion.id_conversacion, entidad);
    return serializarMensaje(entidad);
  }

  async enviarAutomatizado(
    idConversacion: number,
    contenido: string,
    imagenes: string[] = [],
  ): Promise<MensajeSerializado[]> {
    const conversacion = await this.conversacionRepository.findOne({
      where: { id_conversacion: idConversacion },
    });
    if (!conversacion) {
      throw new NotFoundException('La conversación no existe.');
    }
    if (conversacion.modo !== ModoConversacion.IA) {
      throw new BadRequestException('La conversacion no esta en modo IA.');
    }
    if (conversacion.estado === EstadoConversacion.CERRADA) {
      throw new BadRequestException(
        'La conversación está cerrada. Reábrela antes de responder.',
      );
    }

    const texto = contenido.trim();
    if (!texto) {
      throw new BadRequestException('La respuesta no puede estar vacía.');
    }

    const contacto = await this.contactosService.obtener(
      conversacion.id_contacto,
    );
    const envio = await this.instanciasService.prepararEnvio(
      conversacion.id_instancia,
    );
    const entidad = this.mensajeRepository.create({
      id_conversacion: conversacion.id_conversacion,
      id_instancia: conversacion.id_instancia,
      wa_message_id: null,
      direccion: DireccionMensaje.SALIENTE,
      origen: OrigenMensaje.IA,
      tipo: TipoMensaje.TEXTO,
      contenido: texto,
      media_url: null,
      estado: EstadoMensaje.PENDIENTE,
      metadata: { automatizado: true },
    });
    await this.mensajeRepository.save(entidad);

    try {
      const resultado = await this.instanciasService.enviarTexto(
        envio,
        contacto.telefono_e164,
        texto,
      );
      entidad.wa_message_id = resultado.idExterno;
      entidad.estado = resultado.estado;
      await this.mensajeRepository.save(entidad);

      if (resultado.estado === EstadoMensaje.FALLIDO) {
        throw new Error('El proveedor rechazó el mensaje automatizado.');
      }
    } catch {
      entidad.estado = EstadoMensaje.FALLIDO;
      entidad.metadata = {
        ...(entidad.metadata ?? {}),
        error: 'No se pudo entregar el mensaje automatizado.',
      };
      await this.mensajeRepository.save(entidad);
      this.emitirMensaje(entidad);
      throw new BadGatewayException(
        'No se pudo enviar la respuesta por WhatsApp. Verifica la conexión de la instancia.',
      );
    }

    await this.conversacionRepository.update(conversacion.id_conversacion, {
      ultimo_mensaje_at: entidad.fecha_creacion,
    });
    this.emitirMensaje(entidad);
    this.emitirConversacion(conversacion.id_conversacion, entidad);
    const mensajes = [serializarMensaje(entidad)];
    for (const imagen of imagenes) {
      if (imagen.trim()) {
        mensajes.push(
          await this.enviarMediaAutomatizado(idConversacion, imagen, undefined),
        );
      }
    }
    return mensajes;
  }

  async enviarMediaAutomatizado(
    idConversacion: number,
    mediaUrl: string,
    caption?: string,
  ): Promise<MensajeSerializado> {
    const conversacion = await this.conversacionRepository.findOne({
      where: { id_conversacion: idConversacion },
    });
    if (!conversacion)
      throw new NotFoundException('La conversación no existe.');
    if (conversacion.modo !== ModoConversacion.IA) {
      throw new BadRequestException('La conversacion no esta en modo IA.');
    }
    if (conversacion.estado === EstadoConversacion.CERRADA) {
      throw new BadRequestException(
        'La conversación está cerrada. Reábrela antes de responder.',
      );
    }

    const url = mediaUrl.trim();
    if (!/^https:\/\//i.test(url)) {
      throw new BadRequestException('La imagen debe usar HTTPS.');
    }
    const extension = new URL(url).pathname.split('.').pop()?.toLowerCase();
    const mimeType =
      extension === 'png'
        ? 'image/png'
        : extension === 'webp'
          ? 'image/webp'
          : extension === 'gif'
            ? 'image/gif'
            : 'image/jpeg';
    const texto = caption?.trim() || null;
    const contacto = await this.contactosService.obtener(
      conversacion.id_contacto,
    );
    const envio = await this.instanciasService.prepararEnvio(
      conversacion.id_instancia,
    );
    const entidad = this.mensajeRepository.create({
      id_conversacion: conversacion.id_conversacion,
      id_instancia: conversacion.id_instancia,
      wa_message_id: null,
      direccion: DireccionMensaje.SALIENTE,
      origen: OrigenMensaje.IA,
      tipo: TipoMensaje.IMAGEN,
      contenido: texto || '[imagen]',
      media_url: url,
      estado: EstadoMensaje.PENDIENTE,
      metadata: { automatizado: true, mime_type: mimeType },
    });
    await this.mensajeRepository.save(entidad);

    try {
      const resultado = await this.instanciasService.enviarMedia(
        envio,
        contacto.telefono_e164,
        {
          tipo: 'IMAGEN',
          media: url,
          mimeType,
          caption: texto ?? undefined,
        },
      );
      entidad.wa_message_id = resultado.idExterno;
      entidad.estado = resultado.estado;
      await this.mensajeRepository.save(entidad);
      if (resultado.estado === EstadoMensaje.FALLIDO) {
        throw new Error('El proveedor rechazó la imagen automatizada.');
      }
    } catch {
      entidad.estado = EstadoMensaje.FALLIDO;
      entidad.metadata = {
        ...(entidad.metadata ?? {}),
        error: 'No se pudo entregar la imagen automatizada.',
      };
      await this.mensajeRepository.save(entidad);
      this.emitirMensaje(entidad);
      throw new BadGatewayException(
        'No se pudo enviar la imagen por WhatsApp. Verifica la conexión de la instancia.',
      );
    }

    await this.conversacionRepository.update(conversacion.id_conversacion, {
      ultimo_mensaje_at: entidad.fecha_creacion,
    });
    this.emitirMensaje(entidad);
    this.emitirConversacion(conversacion.id_conversacion, entidad);
    return serializarMensaje(entidad);
  }

  async enviarMedia(
    idConversacion: number,
    tipo: SolicitudEnvioMedia['tipo'],
    mediaData: string,
    mimeType: string,
    nombreArchivo: string | undefined,
    caption: string | undefined,
    idUsuario: number,
    responderA?: string,
  ): Promise<MensajeSerializado> {
    const conversacion = await this.conversacionRepository.findOne({
      where: { id_conversacion: idConversacion },
    });
    if (!conversacion)
      throw new NotFoundException('La conversación no existe.');
    if (conversacion.estado === EstadoConversacion.CERRADA) {
      throw new BadRequestException(
        'La conversación está cerrada. Reábrela antes de responder.',
      );
    }
    this.validarMedia(mediaData, mimeType);

    const contacto = await this.contactosService.obtener(
      conversacion.id_contacto,
    );
    const envio = await this.instanciasService.prepararEnvio(
      conversacion.id_instancia,
    );
    const citado = await this.obtenerMensajeCitado(
      conversacion.id_conversacion,
      responderA,
      [contacto.nombre, contacto.apellido].filter(Boolean).join(' ').trim() ||
        null,
    );
    const subida = await this.cloudinaryService.subirMediaWhatsapp(
      mediaData,
      tipo,
      mimeType,
    );
    const entidad = this.mensajeRepository.create({
      id_conversacion: conversacion.id_conversacion,
      id_instancia: conversacion.id_instancia,
      wa_message_id: null,
      direccion: DireccionMensaje.SALIENTE,
      origen: OrigenMensaje.AGENTE,
      tipo: tipo as TipoMensaje,
      contenido: caption?.trim() || nombreArchivo || `[${tipo.toLowerCase()}]`,
      media_url: subida.url_imagen,
      estado: EstadoMensaje.PENDIENTE,
      metadata: {
        id_usuario: idUsuario,
        mime_type: mimeType,
        nombre_archivo: nombreArchivo,
        ...(citado
          ? {
              responder_a: citado.id,
              responder_a_contenido: citado.texto,
              responder_a_es_entrante: !citado.fromMe,
              responder_a_nombre: citado.nombreCliente,
              responder_a_media_url: citado.mediaUrl,
              responder_a_tipo: citado.tipo,
            }
          : {}),
      },
    });
    await this.mensajeRepository.save(entidad);

    try {
      const resultado = await this.instanciasService.enviarMedia(
        envio,
        contacto.telefono_e164,
        { tipo, media: subida.url_imagen, mimeType, nombreArchivo, caption },
        citado,
      );
      entidad.wa_message_id = resultado.idExterno;
      entidad.estado = resultado.estado;
      await this.mensajeRepository.save(entidad);
      if (resultado.estado === EstadoMensaje.FALLIDO) {
        throw new Error('Evolution no devolvió el identificador del mensaje.');
      }
    } catch (error) {
      const detalle =
        error instanceof Error && error.message
          ? error.message.slice(0, 300)
          : 'No se pudo entregar el archivo por el proveedor.';
      entidad.estado = EstadoMensaje.FALLIDO;
      entidad.metadata = {
        ...(entidad.metadata ?? {}),
        error: detalle,
      };
      await this.mensajeRepository.save(entidad);
      this.emitirMensaje(entidad);
      throw new BadGatewayException(
        'No se pudo enviar el archivo por WhatsApp. Verifica la conexión de la instancia.',
      );
    }

    await this.conversacionRepository.update(conversacion.id_conversacion, {
      modo: ModoConversacion.HUMANO,
      ultimo_mensaje_at: entidad.fecha_creacion,
    });
    this.emitirMensaje(entidad);
    this.emitirConversacion(conversacion.id_conversacion, entidad);
    return serializarMensaje(entidad);
  }

  private validarMedia(mediaData: string, mimeType: string): void {
    if (!TIPOS_MEDIA_PERMITIDOS.has(mimeType.toLowerCase())) {
      throw new BadRequestException(
        'El tipo de archivo no está permitido para WhatsApp.',
      );
    }
    if (!mediaData.startsWith('data:')) {
      throw new BadRequestException('El archivo debe enviarse como data URL.');
    }
    const separador = mediaData.indexOf(',');
    if (separador < 0) {
      throw new BadRequestException('El archivo multimedia no es válido.');
    }
    const base64 = mediaData.slice(separador + 1).replace(/\s/g, '');
    const bytes =
      Math.floor((base64.length * 3) / 4) -
      (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
    if (!Number.isFinite(bytes) || bytes <= 0 || bytes > LIMITE_MEDIA_BYTES) {
      throw new BadRequestException('El archivo no puede superar 15 MB.');
    }
  }

  private async obtenerMensajeCitado(
    idConversacion: number,
    waMessageId?: string,
    nombreCliente?: string | null,
  ): Promise<MensajeCitado | undefined> {
    if (!waMessageId) return undefined;
    const mensaje = await this.mensajeRepository.findOne({
      where: { id_conversacion: idConversacion, wa_message_id: waMessageId },
    });
    if (!mensaje?.wa_message_id) return undefined;
    return {
      id: mensaje.wa_message_id,
      texto: mensaje.contenido ?? `[${mensaje.tipo.toLowerCase()}]`,
      fromMe: mensaje.direccion === DireccionMensaje.SALIENTE,
      nombreCliente: nombreCliente ?? null,
      mediaUrl: mensaje.media_url,
      tipo: mensaje.tipo,
    };
  }

  async listar(
    idConversacion: number,
    antesDe?: number,
    limite?: number,
  ): Promise<PaginaMensajes> {
    const conversacion = await this.conversacionRepository.findOne({
      where: { id_conversacion: idConversacion },
      select: { id_conversacion: true },
    });
    if (!conversacion) {
      throw new NotFoundException('La conversación no existe.');
    }

    const tamano = Math.min(Math.max(limite ?? LIMITE_MENSAJES, 1), 100);
    const query = this.mensajeRepository
      .createQueryBuilder('mensaje')
      .where('mensaje.id_conversacion = :idConversacion', { idConversacion })
      .orderBy('mensaje.id_mensaje', 'DESC')
      .take(tamano + 1);

    if (antesDe) {
      query.andWhere('mensaje.id_mensaje < :antesDe', { antesDe });
    }

    const filas = await query.getMany();
    const tieneMas = filas.length > tamano;
    const mensajes = filas.slice(0, tamano).reverse();
    await this.hidratarReferencias(mensajes, idConversacion);
    const serializados = mensajes.map(serializarMensaje);

    return {
      mensajes: serializados,
      tiene_mas: tieneMas,
      siguiente_antes_de: tieneMas
        ? (serializados[0]?.id_mensaje ?? null)
        : null,
    };
  }

  private async hidratarReferencias(
    mensajes: Mensaje[],
    idConversacion: number,
  ): Promise<void> {
    const idsCitados = mensajes
      .map((mensaje) => {
        const metadata = mensaje.metadata;
        if (!metadata) return null;
        const id =
          typeof metadata.responder_a === 'string'
            ? metadata.responder_a
            : typeof metadata.mensaje_citado === 'string'
              ? metadata.mensaje_citado
              : null;
        return id;
      })
      .filter((id): id is string => !!id);

    if (idsCitados.length === 0) return;

    const citados = await this.mensajeRepository.find({
      where: {
        id_conversacion: idConversacion,
        wa_message_id: In([...new Set(idsCitados)]),
      },
    });
    const citadosPorId = new Map(
      citados
        .filter(
          (mensaje): mensaje is Mensaje & { wa_message_id: string } =>
            typeof mensaje.wa_message_id === 'string',
        )
        .map((mensaje) => [mensaje.wa_message_id, mensaje]),
    );

    for (const mensaje of mensajes) {
      const metadata = mensaje.metadata;
      if (!metadata) continue;
      const id =
        typeof metadata.responder_a === 'string'
          ? metadata.responder_a
          : typeof metadata.mensaje_citado === 'string'
            ? metadata.mensaje_citado
            : null;
      const citado = id ? citadosPorId.get(id) : undefined;
      if (!citado) continue;

      mensaje.metadata = {
        ...metadata,
        responder_a: citado.wa_message_id,
        responder_a_contenido:
          citado.contenido ?? `[${citado.tipo.toLowerCase()}]`,
        responder_a_es_entrante: citado.direccion === DireccionMensaje.ENTRANTE,
        responder_a_media_url: citado.media_url,
        responder_a_tipo: citado.tipo,
      };
    }
  }

  async actualizarEstadoPorWaId(
    idInstancia: number,
    idExterno: string,
    estado: EstadoMensaje,
  ): Promise<void> {
    const mensaje = await this.mensajeRepository.findOne({
      where: {
        id_instancia: idInstancia,
        wa_message_id: idExterno,
      },
    });
    if (!mensaje) return;

    if (estado === EstadoMensaje.FALLIDO) {
      if (
        mensaje.estado !== EstadoMensaje.PENDIENTE &&
        mensaje.estado !== EstadoMensaje.FALLIDO
      ) {
        return;
      }
    } else if (RANGO_ESTADO[estado] <= RANGO_ESTADO[mensaje.estado]) {
      return;
    }

    mensaje.estado = estado;
    await this.mensajeRepository.save(mensaje);
    this.gateway.emitirEstadoMensaje({
      id_mensaje: mensaje.id_mensaje,
      id_conversacion: mensaje.id_conversacion,
      wa_message_id: mensaje.wa_message_id,
      estado: mensaje.estado,
    });
  }

  private emitirMensaje(mensaje: Mensaje): void {
    this.gateway.emitirMensajeNuevo(serializarMensaje(mensaje));
  }

  private emitirConversacion(idConversacion: number, mensaje: Mensaje): void {
    this.gateway.emitirConversacionActualizada({
      id_conversacion: idConversacion,
      ultimo_mensaje_at: mensaje.fecha_creacion.toISOString(),
      ultimo_mensaje: serializarMensaje(mensaje),
    });
  }
}
