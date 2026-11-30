import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, Length, MaxLength, ValidateIf } from 'class-validator';
import { ManualAreaField } from '../../../common/decorators/manual-area-field.decorator';
import { MultiPolygonField } from '../../../common/decorators/multi-polygon-field.decorator';
import { BlockStatus } from '../../../common/enums/block-status.enum';
import { IMultiPolygon } from '../../../common/interfaces/geometry.interface';

interface CreateDtoShape {
  boundaryId?: string;
  geometry?: IMultiPolygon;
}

/** `regionId` is not sent: the block's region is derived from its outline by the database. */
export class CreateBlockDto {
  @ApiProperty({minLength: 3, maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @Length(3,200)
  name!: string;

  @ApiPropertyOptional({ default: '', maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @ApiPropertyOptional({ enum: BlockStatus, enumName: 'BlockStatus', default: BlockStatus.active })
  @IsOptional()
  @IsEnum(BlockStatus)
  status?: BlockStatus;

  /**
   * A finished draft boundary of the same project that no region, block or parcel owns yet.
   * Send either `boundaryId` or `geometry`.
   */
  @ApiPropertyOptional({ format: 'uuid', description: 'Existing draft boundary to use instead of geometry' })
  @ValidateIf((o: CreateDtoShape) => o.geometry === undefined)
  @IsUUID()
  boundaryId?: string;

  /** Without `boundaryId`, the handler creates the block's boundary row from this geometry in the same transaction. */
  @ValidateIf((o: CreateDtoShape) => o.boundaryId === undefined)
  @MultiPolygonField({ optional: true })
  geometry?: IMultiPolygon;

  /** Stored on the boundary: set on the new boundary created from `geometry`, or on the draft named by `boundaryId`. */
  @ManualAreaField()
  manualAreaM2?: number | null;
}
