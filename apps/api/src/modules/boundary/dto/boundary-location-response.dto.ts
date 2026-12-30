import { ApiProperty } from '@nestjs/swagger';
import type { IPoint, Position } from '@/common/interfaces/geometry.interface';
import { Expose } from 'class-transformer';

export class BoundaryLocationResponseDto implements IPoint {
  @ApiProperty({ enum: ['Point'] })
  @Expose()
  type!: 'Point';

  @ApiProperty({
    description: 'Geographic location in WGS 84, [longitude, latitude]',
    type: 'array',
    items: { type: 'number' },
    minItems: 2,
    maxItems: 2,
    example: [8.685, 50.115],
  })
  @Expose()
  coordinates!: Position;

  static from(point: IPoint): BoundaryLocationResponseDto {
    const dto = new BoundaryLocationResponseDto();
    dto.type = 'Point';
    dto.coordinates = point.coordinates;
    return dto;
  }
}
