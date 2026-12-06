import { Body, Controller, Header, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolUsuario } from '../user/entity/usuario.entity';
import { DropiBuyerProfileService } from './dropi-buyer-profile.service';

@Controller('dropi/buyer-profile')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
export class DropiBuyerProfileController {
  constructor(private readonly profiles: DropiBuyerProfileService) {}

  @Post()
  @Header('Cache-Control', 'no-store')
  lookup(@Body() body: unknown) {
    return this.profiles.lookup(body);
  }
}
