import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { JWT_SECRET } from '../config/constants';
import { ActualizarIntegracionDto } from './dto/actualizar-integracion.dto';
import { CrearIntegracionDto } from './dto/crear-integracion.dto';
import { MetaAdsService } from '../meta/meta-ads.service';
import {
  Integracion,
  PlataformaIntegracion,
} from './entity/integracion.entity';
import {
  cifrarApiKey,
  descifrarApiKey,
  enmascararApiKey,
} from './util/cifrador-api-key';

export interface ResultadoPrueba {
  ok: boolean;
  mensaje: string;
}

const WHATSAPP_API_TIMEOUT_MS = 10000;

/**
 * Claves de `config` que nunca deben viajar al navegador. Se filtran por
 * nombre, no por plataforma, para que un secreto nuevo no se filtre por
 * olvidar agregarlo a una lista de excepciones.
 */
const CLAVES_SECRETAS = new Set([
  'client_secret',
  'app_secret',
  'access_token',
  'api_key',
  'appsecret_proof',
  'token',
  'password',
  'secret',
]);

export interface CredencialesIntegracion {
  apiKey: string;
  config: Record<string, string> | null;
}

export interface IntegracionSerializada {
  id_integracion: number;
  plataforma: Integracion['plataforma'];
  etiqueta: string;
  api_key_enmascarada: string;
  config: Record<string, string> | null;
  activo: boolean;
  fecha_creacion: Date;
  ultima_prueba_ok: boolean | null;
  mensaje_ultima_prueba: string | null;
  fecha_ultima_prueba: Date | null;
}

@Injectable()
export class IntegracionService {
  constructor(
    @InjectRepository(Integracion)
    private readonly integracionRepository: Repository<Integracion>,
    private readonly configService: ConfigService,
    private readonly metaAdsService: MetaAdsService,
  ) {}

  private get secreto(): string {
    return this.configService.get<string>(JWT_SECRET) ?? '';
  }

  private serializar(integracion: Integracion): IntegracionSerializada {
    const configVisible: Record<string, string> = {};
    for (const [clave, valor] of Object.entries(integracion.config ?? {})) {
      const esSecreto = CLAVES_SECRETAS.has(clave.toLowerCase());
      if (!esSecreto && !valor.startsWith('aesgcm.')) {
        configVisible[clave] = valor;
      }
    }
    return {
      id_integracion: integracion.id_integracion,
      plataforma: integracion.plataforma,
      etiqueta: integracion.etiqueta,
      api_key_enmascarada: enmascararApiKey(
        descifrarApiKey(this.secreto, integracion.api_key_cifrada),
      ),
      config: Object.keys(configVisible).length > 0 ? configVisible : null,
      activo: integracion.activo,
      fecha_creacion: integracion.fecha_creacion,
      ultima_prueba_ok: integracion.ultima_prueba_ok ?? null,
      mensaje_ultima_prueba: integracion.mensaje_ultima_prueba ?? null,
      fecha_ultima_prueba: integracion.fecha_ultima_prueba ?? null,
    };
  }

  async findById(idIntegracion: number): Promise<Integracion> {
    const integracion = await this.integracionRepository.findOne({
      where: { id_integracion: idIntegracion },
    });
    if (!integracion) {
      throw new NotFoundException('La conexión no existe.');
    }
    return integracion;
  }

  async listar(): Promise<IntegracionSerializada[]> {
    const integraciones = await this.integracionRepository.find({
      where: { plataforma: In(Object.values(PlataformaIntegracion)) },
      order: { fecha_creacion: 'DESC' },
    });
    return integraciones.map((integracion) => this.serializar(integracion));
  }

  /**
   * Devuelve la primera conexión activa de una plataforma. Se usa para
   * resolver la configuración de WhatsApp sin acoplar el módulo al id.
   */
  async buscarActivaPorPlataforma(
    plataforma: PlataformaIntegracion,
  ): Promise<Integracion | null> {
    return this.integracionRepository.findOne({
      where: { plataforma, activo: true },
      order: { id_integracion: 'ASC' },
    });
  }

  /** Credenciales descifradas para que otro dominio hable con el proveedor. */
  async obtenerCredenciales(
    idIntegracion: number,
  ): Promise<CredencialesIntegracion> {
    const integracion = await this.findById(idIntegracion);
    return {
      apiKey: descifrarApiKey(this.secreto, integracion.api_key_cifrada),
      config: integracion.config,
    };
  }

  async crear(dto: CrearIntegracionDto): Promise<IntegracionSerializada> {
    const integracion = this.integracionRepository.create({
      plataforma: dto.plataforma,
      etiqueta: dto.etiqueta,
      api_key_cifrada: cifrarApiKey(this.secreto, dto.api_key),
      config: dto.config ?? null,
      activo: true,
    });
    const guardada = await this.integracionRepository.save(integracion);
    return this.serializar(guardada);
  }

  async actualizar(
    idIntegracion: number,
    dto: ActualizarIntegracionDto,
  ): Promise<IntegracionSerializada> {
    const integracion = await this.findById(idIntegracion);

    if (dto.etiqueta !== undefined) {
      integracion.etiqueta = dto.etiqueta;
    }
    if (dto.activo !== undefined) {
      integracion.activo = dto.activo;
    }
    if (dto.config !== undefined) {
      integracion.config = dto.config ?? null;
    }
    if (dto.api_key !== undefined && dto.api_key !== '') {
      integracion.api_key_cifrada = cifrarApiKey(this.secreto, dto.api_key);
      integracion.ultima_prueba_ok = null;
      integracion.mensaje_ultima_prueba = null;
      integracion.fecha_ultima_prueba = null;
    }

    const guardada = await this.integracionRepository.save(integracion);
    return this.serializar(guardada);
  }

  async eliminar(idIntegracion: number): Promise<void> {
    await this.findById(idIntegracion);
    await this.integracionRepository.delete({ id_integracion: idIntegracion });
  }

  async probar(idIntegracion: number): Promise<ResultadoPrueba> {
    const integracion = await this.findById(idIntegracion);

    const apiKey = descifrarApiKey(this.secreto, integracion.api_key_cifrada);

    if (!apiKey) {
      throw new BadRequestException(
        'La conexión no tiene una API key asociada para probar.',
      );
    }

    let resultado: ResultadoPrueba;

    if (integracion.plataforma === PlataformaIntegracion.META_ADS) {
      resultado = await this.consultarMetaAds(integracion, apiKey);
    } else if (integracion.plataforma === PlataformaIntegracion.WHATSAPP) {
      resultado = await this.consultarWhatsapp(integracion, apiKey);
    } else {
      resultado = {
        ok: false,
        mensaje:
          'Esta plataforma aún no tiene una prueba de conexión disponible.',
      };
    }

    integracion.ultima_prueba_ok = resultado.ok;
    integracion.mensaje_ultima_prueba = resultado.mensaje;
    integracion.fecha_ultima_prueba = new Date();
    await this.integracionRepository.save(integracion);

    return resultado;
  }

  private async consultarMetaAds(
    integracion: Integracion,
    accessToken: string,
  ): Promise<ResultadoPrueba> {
    const config = integracion.config ?? {};
    const appId = config['app_id']?.trim();
    const adAccountId = config['ad_account_id']?.trim();

    if (!appId || !adAccountId) {
      return {
        ok: false,
        mensaje:
          'A esta conexión de Meta Ads le falta el App ID o la cuenta de anuncios. Vuelve a conectarla desde Configuración → Conexiones.',
      };
    }

    const appSecret = this.leerSecretoConfig(config['app_secret']);
    if (!appSecret) {
      return {
        ok: false,
        mensaje:
          'A esta conexión de Meta Ads le falta el App Secret. Vuelve a conectarla desde Configuración → Conexiones.',
      };
    }

    return this.metaAdsService.probar({
      appId,
      appSecret,
      accessToken,
      adAccountId,
    });
  }

  /** Lee un secreto de `config`, descifrándolo si está cifrado con AES-GCM. */
  private leerSecretoConfig(valor: string | undefined): string | null {
    if (!valor) return null;
    if (!valor.startsWith('aesgcm.')) return valor;
    if (!this.secreto) return null;
    try {
      return descifrarApiKey(this.secreto, valor);
    } catch {
      return null;
    }
  }

  private async consultarWhatsapp(
    integracion: Integracion,
    apiKey: string,
  ): Promise<ResultadoPrueba> {
    const baseUrl = integracion.config?.['base_url']?.trim();
    if (!baseUrl) {
      return {
        ok: false,
        mensaje:
          'Esta conexión de WhatsApp no tiene registrada la URL de Evolution API. Configúrala en Configuración → WhatsApp.',
      };
    }

    const url = `${baseUrl.replace(/\/+$/, '')}/instance/fetchInstances`;
    const controlador = new AbortController();
    const temporizador = setTimeout(
      () => controlador.abort(),
      WHATSAPP_API_TIMEOUT_MS,
    );

    try {
      const respuesta = await fetch(url, {
        headers: {
          apikey: apiKey,
          Accept: 'application/json',
        },
        signal: controlador.signal,
      });

      if (respuesta.ok) {
        return {
          ok: true,
          mensaje: 'Conexión verificada con Evolution API correctamente.',
        };
      }

      if (respuesta.status === 401 || respuesta.status === 403) {
        return {
          ok: false,
          mensaje:
            'Evolution API rechazó la API key. Verifica la clave configurada en el servidor de Evolution.',
        };
      }
      if (respuesta.status === 404) {
        return {
          ok: false,
          mensaje: `No se encontró Evolution API en ${baseUrl}. Revisa la URL del servidor.`,
        };
      }

      return {
        ok: false,
        mensaje: `Evolution API respondió con un error (HTTP ${respuesta.status}).`,
      };
    } catch {
      return {
        ok: false,
        mensaje:
          'No se pudo contactar Evolution API (sin respuesta o tiempo de espera agotado). Verifica que el servidor esté encendido y la URL sea correcta.',
      };
    } finally {
      clearTimeout(temporizador);
    }
  }
}
