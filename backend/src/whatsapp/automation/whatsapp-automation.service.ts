import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'node:crypto';
import { AUTOMATION_SALES_POLICY } from './automation-sales-policy';
import {
  N8N_AUTOMATION_SECRET,
  N8N_INCOMING_WEBHOOK_URL,
} from '../../config/constants';
import type {
  ConversacionSerializada,
  MensajeSerializado,
} from '../conversaciones/conversacion.serializer';

const TIMEOUT_MS = 5000;

@Injectable()
export class WhatsappAutomationService {
  private readonly logger = new Logger(WhatsappAutomationService.name);

  constructor(private readonly configService: ConfigService) {}

  async notificarMensajeEntrante(
    conversacion: ConversacionSerializada,
    mensaje: MensajeSerializado,
    historial: MensajeSerializado[] = [],
  ): Promise<void> {
    const url = this.configService
      .get<string>(N8N_INCOMING_WEBHOOK_URL)
      ?.trim();
    const secreto = this.configService
      .get<string>(N8N_AUTOMATION_SECRET)
      ?.trim();

    if (!url || !secreto) return;

    const timestamp = String(Date.now());
    const payload = {
      evento: 'whatsapp.mensaje_entrante',
      politica_comercial: AUTOMATION_SALES_POLICY,
      fecha: new Date().toISOString(),
      conversacion,
      mensaje,
      historial,
    };
    const cuerpo = JSON.stringify(payload);
    const firma = createHmac('sha256', secreto)
      .update(`${timestamp}.${cuerpo}`)
      .digest('hex');
    const controlador = new AbortController();
    const temporizador = setTimeout(() => controlador.abort(), TIMEOUT_MS);

    try {
      const respuesta = await fetch(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-heavycult-timestamp': timestamp,
          'x-heavycult-signature': `sha256=${firma}`,
          'x-heavycult-automation-secret': secreto,
        },
        body: cuerpo,
        signal: controlador.signal,
      });
      if (!respuesta.ok) {
        throw new Error(`n8n respondió HTTP ${respuesta.status}.`);
      }
    } catch (error) {
      const detalle =
        error instanceof Error ? error.message : 'Error desconocido.';
      this.logger.warn(
        `No se pudo notificar el mensaje entrante a n8n: ${detalle}`,
      );
    } finally {
      clearTimeout(temporizador);
    }
  }
}
