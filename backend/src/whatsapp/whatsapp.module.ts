import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { IntegracionModule } from '../integracion/integracion.module';
import { CatalogModule } from '../catalog/catalog.module';
import { WhatsappConfiguracionController } from './configuracion/whatsapp-configuracion.controller';
import { WhatsappConfiguracionService } from './configuracion/whatsapp-configuracion.service';
import { ContactosController } from './contactos/contactos.controller';
import { ContactosService } from './contactos/contactos.service';
import { ConversacionesController } from './conversaciones/conversaciones.controller';
import { ConversacionesService } from './conversaciones/conversaciones.service';
import { PROVEEDOR_WHATSAPP } from './core/whatsapp-provider.interface';
import { Contacto } from './entity/contacto.entity';
import { Conversacion } from './entity/conversacion.entity';
import { EventoWhatsapp } from './entity/evento-whatsapp.entity';
import { Mensaje } from './entity/mensaje.entity';
import { WhatsappInstancia } from './entity/whatsapp-instancia.entity';
import { InstanciasController } from './instancias/instancias.controller';
import { InstanciasService } from './instancias/instancias.service';
import { MensajesService } from './mensajes/mensajes.service';
import { EvolutionClient } from './proveedores/evolution/evolution-client';
import { EvolutionMapper } from './proveedores/evolution/evolution.mapper';
import { EvolutionProveedor } from './proveedores/evolution/evolution-proveedor';
import { WhatsappGateway } from './realtime/whatsapp.gateway';
import { EvolutionWebhookController } from './webhook/evolution-webhook.controller';
import { WebhookService } from './webhook/webhook.service';
import { WhatsappAutomationService } from './automation/whatsapp-automation.service';
import { DropiModule } from '../dropi/dropi.module';
import { ShippingModule } from '../shipping/shipping.module';
import { OrdersModule } from '../orders/orders.module';
import { AutomationApiController } from './automation/automation-api.controller';
import { AutomationAuthGuard } from './automation/automation-auth.guard';
import { AutomationCheckoutService } from './automation/automation-checkout.service';
import { CommercialAgentService } from './automation/commercial-agent.service';
import { CommercialAgentController } from './automation/commercial-agent.controller';
import { CommercialDestinationService } from './automation/commercial-destination.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WhatsappInstancia,
      Contacto,
      Conversacion,
      Mensaje,
      EventoWhatsapp,
    ]),
    IntegracionModule,
    AuthModule,
    CatalogModule,
    DropiModule,
    ShippingModule,
    OrdersModule,
  ],
  controllers: [
    CommercialAgentController,
    AutomationApiController,
    EvolutionWebhookController,
    WhatsappConfiguracionController,
    InstanciasController,
    ContactosController,
    ConversacionesController,
  ],
  providers: [
    CommercialDestinationService,
    CommercialAgentService,
    AutomationAuthGuard,
    AutomationCheckoutService,
    EvolutionClient,
    EvolutionMapper,
    EvolutionProveedor,
    {
      provide: PROVEEDOR_WHATSAPP,
      useExisting: EvolutionProveedor,
    },
    WhatsappConfiguracionService,
    InstanciasService,
    ContactosService,
    MensajesService,
    ConversacionesService,
    WebhookService,
    WhatsappGateway,
    WhatsappAutomationService,
  ],
  exports: [InstanciasService, ConversacionesService, MensajesService],
})
export class WhatsappModule {}
