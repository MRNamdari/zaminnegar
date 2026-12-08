import { ApiProperty } from '@nestjs/swagger';
import type { User } from '../entities/user.entity';
import { OtpDispatchResponseDto } from '../../auth/dto/otp-dispatch-response.dto';
import { UserResponseDto } from './user-response.dto';

type Dispatched = { expiresAt: Date; resendAvailableAt: Date } | null;

export class UpdateUserProfileResponseDto {
  @ApiProperty({ type: () => UserResponseDto, description: 'The account after the change; a new phone number is not in it until confirmed' })
  user!: UserResponseDto;

  @ApiProperty({
    type: () => OtpDispatchResponseDto,
    nullable: true,
    description: 'Present when a new primary phone number was requested: the code that was sent to it',
  })
  phoneChallenge!: OtpDispatchResponseDto | null;

  @ApiProperty({
    type: () => OtpDispatchResponseDto,
    nullable: true,
    description: 'Present when a new second phone number was requested: the code that was sent to it',
  })
  secondaryPhoneChallenge!: OtpDispatchResponseDto | null;

  static of(user: User, phoneChallenge: Dispatched, secondaryPhoneChallenge: Dispatched): UpdateUserProfileResponseDto {
    return {
      user: UserResponseDto.from(user),
      phoneChallenge: phoneChallenge ? OtpDispatchResponseDto.of(phoneChallenge) : null,
      secondaryPhoneChallenge: secondaryPhoneChallenge ? OtpDispatchResponseDto.of(secondaryPhoneChallenge) : null,
    };
  }
}
