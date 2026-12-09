import { ApiProperty } from '@nestjs/swagger';

export class LoginMethodsResponseDto {
  @ApiProperty({
    description: 'Whether this account can sign in with a username and password',
  })
  passwordAvailable!: boolean;

  @ApiProperty({
    description: 'Whether this account can sign in with a one-time code right now',
  })
  otpAvailable!: boolean;
}
