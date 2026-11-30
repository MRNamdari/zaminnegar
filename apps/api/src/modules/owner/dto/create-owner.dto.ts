import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OwnerStatus } from '@/common/enums/owner-status.enum';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { OwnerType } from '@/common/enums/owner-type.enum';

export class CreateOwnerDto {
  @ApiProperty({ maxLength: 200, minLength: 3 })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(200)
  name!: string;

  @ApiPropertyOptional({
    type: 'string',
    maxLength: 50,
    nullable: true,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(13)
  phone?: string | null;

  @ApiPropertyOptional({
    type: 'string',
    maxLength: 320,
    nullable: true,
    required: false,
  })
  @IsOptional()
  @IsEmail()
  @MaxLength(320)
  email?: string | null;

  @ApiPropertyOptional({ type: 'string', nullable: true, required: false })
  @IsOptional()
  @IsString()
  notes?: string | null;

  @ApiProperty()
  @IsString()
  nationalId!: string;

  @ApiProperty({ enum: OwnerStatus, default: OwnerStatus.pending })
  @IsEnum(OwnerStatus)
  status!: OwnerStatus;

  @ApiProperty({ enum: OwnerType, default: OwnerType.owner })
  @IsEnum(OwnerType)
  type!: OwnerType;
}
