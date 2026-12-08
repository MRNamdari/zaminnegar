import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, Matches, MaxLength, ValidateIf } from 'class-validator';
import { USERNAME_PATTERN } from '../../auth/utils/account-identifier';
import { normalizeIranMobile } from '../../auth/utils/iran-phone';
import { DefinedIfPresent } from '../../auth/validators/defined-if-present.decorator';
import { E164_IRAN_MOBILE } from '../../auth/validators/iran-mobile.decorator';

const toE164 = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? (normalizeIranMobile(value) ?? value) : value);

const lower = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim().toLowerCase() : value);

export class UpdateUserProfileDto {
  @ApiPropertyOptional({
    pattern: USERNAME_PATTERN.source,
    minLength: 3,
    maxLength: 32,
    example: 'farmer_ali',
    description: 'Lower case letters, digits and "_"; not only digits. Case-insensitive.',
  })
  @DefinedIfPresent()
  @Transform(lower)
  @IsString()
  @Matches(USERNAME_PATTERN, { message: 'username must be 3-32 characters of a-z, 0-9 and "_", and not only digits' })
  @Length(3, 32)
  username?: string;

  @ApiPropertyOptional({ type: String, format: 'email', nullable: true, maxLength: 320, description: 'null removes the email' })
  @ValidateIf((_object, value: unknown) => value !== undefined && value !== null)
  @Transform(lower)
  @IsEmail()
  @MaxLength(320)
  email?: string | null;

  @ApiPropertyOptional({
    format: 'password',
    writeOnly: true,
    description:
      'Required to change your own password or to remove your own second phone number. Ignored when an administrator changes another account.',
  })
  @DefinedIfPresent()
  @IsString()
  @Length(1, 128)
  currentPassword?: string;

  @ApiPropertyOptional({ format: 'password', minLength: 10, maxLength: 128, writeOnly: true, description: 'Ends every session of the account' })
  @DefinedIfPresent()
  @IsString()
  @Length(10, 128)
  newPassword?: string;

  @ApiPropertyOptional({
    type: String,
    example: '09123456789',
    description:
      'Iranian mobile number in any common format. It is not applied yet: a code is sent to it, then `POST /users/:id/phone/confirm` applies it.',
  })
  @DefinedIfPresent()
  @Transform(toE164)
  @Matches(E164_IRAN_MOBILE, { message: 'phone must be a valid Iranian mobile number' })
  phone?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: '09123456789',
    description:
      'A second Iranian mobile number, verified the same way as `phone` (a code is sent to it; finish with `POST /users/:id/secondary-phone/confirm`). ' +
      'null removes it at once; the owner must then send `currentPassword`. It can never be a number that is already anyone\'s primary or second number.',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined && value !== null)
  @Transform(toE164)
  @Matches(E164_IRAN_MOBILE, { message: 'secondaryPhone must be a valid Iranian mobile number' })
  secondaryPhone?: string | null;
}
