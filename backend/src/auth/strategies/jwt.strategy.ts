import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JWT_SECRET } from '../../config/constants';
import { EstadoUsuario, RolUsuario } from '../../user/entity/usuario.entity';
import { UserService } from '../../user/user.service';

export interface JwtPayload {
  sub: number;
  correo: string;
  rol: RolUsuario;
}

export interface AuthUser {
  id_usuario: number;
  correo: string;
  rol: RolUsuario;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly users: UserService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request) =>
          (request as { cookies?: Record<string, string> }).cookies?.jwt ??
          null,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>(JWT_SECRET)!,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.users.findById(payload.sub).catch(() => null);
    if (
      !user ||
      user.estado !== EstadoUsuario.ACTIVO ||
      (user.bloqueado_hasta && user.bloqueado_hasta.getTime() > Date.now())
    )
      throw new UnauthorizedException('La sesión ya no tiene acceso.');
    return {
      id_usuario: user.id_usuario,
      correo: user.correo,
      rol: user.rol,
    };
  }
}
