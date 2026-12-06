import { IsEnum, IsObject, IsOptional } from 'class-validator';
import { EtapaConversacion } from '../../entity/whatsapp.enums';

export class ActualizarAutomatizacionDto {
  @IsOptional()
  @IsEnum(EtapaConversacion, {
    message: 'La etapa comercial no es válida.',
  })
  etapa?: EtapaConversacion;

  @IsOptional()
  @IsObject({ message: 'El contexto comercial debe ser un objeto.' })
  contexto_comercial?: Record<string, unknown>;

  @IsOptional()
  @IsObject({ message: 'Los datos del contacto deben ser un objeto.' })
  contacto?: Record<string, unknown>;
}
