import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { OwnerStatus } from '@/common/enums/owner-status.enum';
import {
  IsEmail,
  IsEnum,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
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

  @ApiPropertyOptional({
    type: 'string',
    maxLength: 50,
    nullable: true,
    required: false,
    description:
      'A second Iranian mobile number of the owner. Entered by staff, so it counts as verified',
  })
  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(13)
  secondPhoneNumber?: string | null;

  @ApiPropertyOptional({ type: 'string', nullable: true, required: false })
  @IsOptional()
  @IsString()
  notes?: string | null;

  @ApiProperty({
    description:
      'Ten digits. It is also the username of the owner\'s account and its initial password',
  })
  @IsString()
  nationalId!: string;

  @ApiPropertyOptional({
    type: 'string',
    format: 'date',
    example: '1990-03-21',
    nullable: true,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/.test(value)
      ? value.slice(0, 10)
      : value,
  )
  @IsISO8601({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dateOfBirth must be a date in the form YYYY-MM-DD',
  })
  dateOfBirth?: string | null;

  @ApiPropertyOptional({
    type: 'string',
    maxLength: 200,
    nullable: true,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  fatherName?: string | null;

  @ApiProperty({ enum: OwnerStatus, default: OwnerStatus.pending })
  @IsEnum(OwnerStatus)
  status!: OwnerStatus;

  @ApiProperty({ enum: OwnerType, default: OwnerType.owner })
  @IsEnum(OwnerType)
  type!: OwnerType;
}
