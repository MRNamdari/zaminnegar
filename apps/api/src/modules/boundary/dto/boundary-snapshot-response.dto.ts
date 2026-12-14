import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber } from 'class-validator';

export class BoundarySnapshotResponseDto {
  @ApiProperty({
    type: 'integer',
    description: 'Height of the snapshot image in pixels',
    example: 300,
  })
  @IsNumber()
  height!: number;

  @ApiProperty({
    type: 'integer',
    description: 'Width of the snapshot image in pixels',
    example: 300,
  })
  @IsNumber()
  width!: number;

  @ApiProperty({
    type: 'string',
    format: 'byte',
    description: 'Satellite snapshot image encoded as a base64 string',
  })
  @IsString()
  image!: string;

  @ApiProperty({
    type: 'string',
    description: 'SVG path data for the boundary overlay, in snapshot pixels',
    example:
      'M 140.62 104.48 L 405.45 601.08 L 468.65 566.68 L 211.87 69.88 Z',
  })
  @IsString()
  d!: string;
}
