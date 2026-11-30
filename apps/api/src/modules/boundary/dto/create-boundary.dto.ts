import { ManualAreaField } from '@/common/decorators/manual-area-field.decorator';
import { MultiPolygonField } from '@/common/decorators/multi-polygon-field.decorator';
import { IMultiPolygon } from '@/common/interfaces/geometry.interface';
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateBoundaryDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  projectId!: string;

  @ApiProperty({ maxLength: 200, minLength: 3 })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(200)
  name!: string;

  @MultiPolygonField()
  geometry!: IMultiPolygon;

  @ManualAreaField()
  manualAreaM2?: number | null;
}
