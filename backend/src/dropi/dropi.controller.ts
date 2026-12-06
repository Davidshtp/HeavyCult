import {
  Controller,
  Delete,
  Get,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RolUsuario } from '../user/entity/usuario.entity';
import { DropiService } from './dropi.service';
import { parseInput } from './dropi-result';
import { z } from 'zod';

@Controller('dropi')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
export class DropiController {
  constructor(private readonly dropi: DropiService) {}
  @Get('connection') status() {
    return this.dropi.status();
  }
  @Post('oauth/start') start(@Req() req: { user: { id_usuario: number } }) {
    return this.dropi.start(req.user.id_usuario);
  }
  @Get('oauth/callback') async callback(
    @Query() query: Record<string, string>,
    @Req() req: { user: { id_usuario: number } },
    @Res() res: Response,
  ) {
    const input = parseInput(
      z.object({
        code: z.string().min(1).max(4096),
        state: z.string().length(64),
      }),
      query,
    );
    await this.dropi.finish(input.code, input.state, req.user.id_usuario);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.redirect('/dashboard/configuraciones/dropi?connected=1');
  }
  @Delete('connection') disconnect() {
    return this.dropi.disconnect();
  }
}
