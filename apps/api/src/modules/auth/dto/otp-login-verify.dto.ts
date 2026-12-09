import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { toLatinDigits } from '../utils/iran-phone';

export class OtpLoginVerifyDto {
  @ApiProperty({
    minLength: 3,
    maxLength: 64,
    example: 'farmer_ali',
    description: 'The username the code was requested for',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(64)
  username!: string;

  @ApiProperty({ pattern: '^[0-9]{6}$', example: '123456' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? toLatinDigits(value.trim()) : value,
  )
  @Matches(/^[0-9]{6}$/, { message: 'code must be 6 digits' })
  code!: string;
}
