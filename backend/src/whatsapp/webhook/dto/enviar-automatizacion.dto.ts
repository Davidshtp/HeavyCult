import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export class EnviarAutomatizacionDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : (value as unknown),
  )
  @IsString({ message: 'La respuesta debe ser un texto.' })
  @MinLength(1, { message: 'La respuesta no puede estar vacía.' })
  @MaxLength(4000, {
    message: 'La respuesta no puede superar 4000 caracteres.',
  })
  respuesta_cliente!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsUrl(
    { protocols: ['https'], require_protocol: true },
    {
      each: true,
      message: 'Cada imagen debe ser una URL HTTPS válida.',
    },
  )
  imagenes?: string[];
}
