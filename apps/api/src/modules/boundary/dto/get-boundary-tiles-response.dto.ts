import { ApiProperty } from '@nestjs/swagger';

export class BoundaryTileDto {
  @ApiProperty({ example: 18 })
  z!: number;

  @ApiProperty({ example: 102345 })
  x!: number;

  @ApiProperty({ example: 198765 })
  y!: number;

  @ApiProperty({
    example: '/tiles/18/102345/198765',
  })
  url!: string;
}

export class GetBoundaryTilesResponseDto {
  @ApiProperty()
  boundaryId!: string;

  @ApiProperty({ example: 18 })
  zoom!: number;

  @ApiProperty({
    type: [BoundaryTileDto],
  })
  tiles!: BoundaryTileDto[];
}
