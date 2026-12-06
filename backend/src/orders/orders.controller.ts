import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RolUsuario } from '../user/entity/usuario.entity';
import { money, parseInput } from '../dropi/dropi-result';
import { OrdersService } from './orders.service';
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Get() list(@Query() query: Record<string, unknown>) {
    return this.orders.list(query);
  }
  @Get('statuses') statuses() {
    return this.orders.statuses();
  }
  @Get('by-quote/:id') byQuote(
    @Param('id') id: string,
    @Req() req: { user: { id_usuario: number } },
  ) {
    return this.orders.byQuote(id, req.user.id_usuario);
  }
  @Post('submissions/:id/reconcile') reconcile(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: { user: { id_usuario: number } },
  ) {
    const input = parseInput(
      z.object({ order_id: z.string().regex(/^\d+$/) }).strict(),
      body,
    );
    return this.orders.reconcile(id, input.order_id, req.user.id_usuario);
  }
  @Get('submissions/:id') submission(
    @Param('id') id: string,
    @Req() req: { user: { id_usuario: number } },
  ) {
    return this.orders.submission(id, req.user.id_usuario);
  }
  @Get(':id') get(@Param('id') id: string) {
    return this.orders.get(id);
  }
  @Post() submit(
    @Body() body: unknown,
    @Req() req: { user: { id_usuario: number } },
  ) {
    const input = parseInput(
      z
        .object({
          quote_id: z.uuid(),
          carrier_id: z.number().int().positive(),
          total: money,
          confirmed: z.literal(true),
        })
        .strict(),
      body,
    );
    return this.orders.submit(
      input.quote_id,
      input.carrier_id,
      input.total,
      req.user.id_usuario,
    );
  }
}
