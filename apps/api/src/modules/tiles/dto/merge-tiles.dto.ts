
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MergeTileItemDto {
  @ApiProperty({ example: 18, minimum: 0, maximum: 19 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(19)
  z!: number;

  // Esri tile row
  @ApiProperty({ example: 102744 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  x!: number;

  // Esri tile column
  @ApiProperty({ example: 174533 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  y!: number;
}

export class MergeTilesDto {
  @ApiProperty({
    type: [MergeTileItemDto],
    minItems: 1,
    maxItems: 100,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => MergeTileItemDto)
  tiles!: MergeTileItemDto[];
}
