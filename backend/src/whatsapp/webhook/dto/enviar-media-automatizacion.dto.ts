import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export class EnviarMediaAutomatizacionDto {
  @IsUrl(
    { protocols: ['https'], require_protocol: true },
    {
      message: 'La imagen debe ser una URL HTTPS válida.',
    },
  )
  media_url!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : (value as unknown),
  )
  @IsString({ message: 'El texto debe ser un texto.' })
  @MinLength(1, { message: 'El texto no puede estar vacío.' })
  @MaxLength(4000)
  @IsOptional()
  caption?: string;
}
