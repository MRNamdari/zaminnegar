import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

/** Asks for a sign-in code. The username is the only identifier: the code goes to the account's primary phone. */
export class OtpLoginRequestDto {
  @ApiProperty({
    minLength: 3,
    maxLength: 64,
    example: 'farmer_ali',
    description: 'Case-insensitive. For owners it is the national id',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(64)
  username!: string;
}
