import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class GetBoundaryTilesQueryDto {
  @ApiPropertyOptional({
    description: 'Tile zoom level',
    default: 18,
    minimum: 0,
    maximum: 19,
    example: 18,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(19)
  zoom: number = 18;
}
