import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class BuscarCatalogoDto {
  @IsString({ message: 'El término de búsqueda debe ser texto.' })
  @MaxLength(120, { message: 'El término de búsqueda es demasiado largo.' })
  termino!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  limite?: number;
}
