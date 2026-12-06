import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RolUsuario } from '../user/entity/usuario.entity';
import { externalId, parseInput } from '../dropi/dropi-result';
import { ShippingService } from './shipping.service';
import { quoteInputSchema } from './shipping.schemas';
import { DropiGeographyService } from './dropi-geography.service';
@Controller('shipping')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
export class ShippingController {
  constructor(
    private readonly shipping: ShippingService,
    private readonly geography: DropiGeographyService,
  ) {}
  @Get('cities') cities(@Query('department_id') departmentId: string) {
    return this.geography.citiesByDepartment(
      parseInput(externalId, departmentId),
    );
  }
  @Get('departments') departments() {
    return this.shipping.departments();
  }
  @Get('carriers') carriers() {
    return this.shipping.carriers();
  }
  @Post('quotes') quote(
    @Body() body: unknown,
    @Req() req: { user: { id_usuario: number } },
  ) {
    return this.shipping.quote(
      parseInput(quoteInputSchema, body),
      req.user.id_usuario,
    );
  }
}
