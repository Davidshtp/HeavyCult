import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CatalogService } from '../../catalog/catalog.service';
import { DropiBuyerProfileService } from '../../dropi/dropi-buyer-profile.service';
import { externalId, parseInput } from '../../dropi/dropi-result';
import { ShippingService } from '../../shipping/shipping.service';
import { DropiGeographyService } from '../../shipping/dropi-geography.service';
import { OrdersService } from '../../orders/orders.service';
import { ConversacionesService } from '../conversaciones/conversaciones.service';
import { ModoConversacion } from '../entity/whatsapp.enums';
import { AutomationAuthGuard } from './automation-auth.guard';
import { AutomationCheckoutService } from './automation-checkout.service';
import {
  automationQuoteSchema,
  automationSubmitSchema,
} from './automation-checkout.schemas';
import { serializeAutomationProduct } from './automation-product.serializer';
import { AUTOMATION_SALES_POLICY } from './automation-sales-policy';

@Controller('whatsapp/webhooks/n8n')
@UseGuards(AutomationAuthGuard)
export class AutomationApiController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly shipping: ShippingService,
    private readonly geography: DropiGeographyService,
    private readonly profiles: DropiBuyerProfileService,
    private readonly conversations: ConversacionesService,
    private readonly checkout: AutomationCheckoutService,
    private readonly orders: OrdersService,
  ) {}

  @Get('politica') policy() {
    return AUTOMATION_SALES_POLICY;
  }

  @Get('catalogo/:id') async product(@Param('id', ParseUUIDPipe) id: string) {
    const product = await this.catalog.require(id);
    if (product.estado !== 'ACTIVE')
      throw new BadRequestException(
        'El producto no está activo para la venta.',
      );
    return {
      ok: true,
      producto: serializeAutomationProduct(product),
      politica_comercial: AUTOMATION_SALES_POLICY,
    };
  }

  @Get('departamentos') departments() {
    return this.shipping.departments();
  }

  @Get('departamentos/:id/ciudades') cities(@Param('id') id: string) {
    return this.geography.citiesByDepartment(parseInput(externalId, id));
  }

  @Post('destinatarios/confiabilidad') buyer(@Body() body: unknown) {
    return this.profiles.lookup(body);
  }

  @Get('conversaciones/:id') async conversation(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return {
      conversacion: await this.conversations.obtener(id),
      politica_comercial: AUTOMATION_SALES_POLICY,
    };
  }

  @Post('conversaciones/:id/derivar') handoff(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.conversations.actualizar(id, { modo: ModoConversacion.HUMANO });
  }

  @Post('conversaciones/:id/cotizar') quote(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
  ) {
    return this.checkout.quote(id, parseInput(automationQuoteSchema, body));
  }

  @Post('conversaciones/:id/pedido') submit(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
  ) {
    const input = parseInput(automationSubmitSchema, body);
    return this.checkout.submit(
      id,
      input.quote_id,
      input.confirmation_message_id,
    );
  }

  @Get('conversaciones/:id/pedido') status(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.checkout.status(id);
  }

  @Get('conversaciones/:id/pedido/detalle') async order(
    @Param('id', ParseIntPipe) id: number,
  ) {
    const status = await this.checkout.status(id);
    return status.status === 'CREATED' && status.order_id
      ? this.orders.get(status.order_id)
      : status;
  }
}
