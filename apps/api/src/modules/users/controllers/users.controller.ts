import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiPaginatedResponse } from '../../../common/decorators/api-paginated-response.decorator';
import { PaginatedResponseDto } from '../../../common/dto/paginated-response.dto';
import type { PaginatedResult } from '../../../common/utils/paginate';
import type { Principal } from '../../auth/auth.types';
import { ConfirmPhoneChangeCommand } from '../commands/confirm-phone-change.command';
import { UpdateUserCommand } from '../commands/update-user.command';
import { UpdateUserProfileCommand } from '../commands/update-user-profile.command';
import {
  ApiBadRequestErrors,
  ApiErrorResponse,
  ApiProtectedErrors,
} from '../../auth/decorators/api-error-responses.decorator';
import {
  ApiSessionAuth,
  AuthenticatedOnly,
  CurrentPrincipal,
  RequirePermission,
} from '../../auth/decorators/access.decorators';
import { ConfirmPhoneChangeDto } from '../dto/confirm-phone-change.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { UpdateUserProfileDto } from '../dto/update-user-profile.dto';
import { UpdateUserProfileResponseDto } from '../dto/update-user-profile-response.dto';
import { UserQueryDto } from '../dto/user-query.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { User } from '../entities/user.entity';
import { Action, Resource } from '../../auth/permissions';
import { GetUserQuery } from '../queries/get-user.query';
import { ListUsersQuery } from '../queries/list-users.query';

@ApiTags('users')
@ApiSessionAuth()
@Controller('users')
export class UsersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  @RequirePermission(Resource.user, Action.read, { scope: 'system' })
  @ApiOperation({ summary: 'List accounts (system level)' })
  @ApiPaginatedResponse(UserResponseDto)
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  async list(
    @Query() query: UserQueryDto,
    @CurrentPrincipal() principal: Principal,
  ): Promise<PaginatedResponseDto<UserResponseDto>> {
    const result = await this.queryBus.execute<
      ListUsersQuery,
      PaginatedResult<User>
    >(new ListUsersQuery(principal, query));
    return PaginatedResponseDto.of(result, UserResponseDto.from);
  }

  @Get(':id')
  @AuthenticatedOnly()
  @ApiOperation({
    summary: 'Get an account',
    description:
      'Your own account, or any account with the system-level `user:read` permission.',
  })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  @ApiErrorResponse(404, 'No such account (`USER_NOT_FOUND`)')
  async get(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentPrincipal() principal: Principal,
  ): Promise<UserResponseDto> {
    const user = await this.queryBus.execute<GetUserQuery, User>(
      new GetUserQuery(principal, id),
    );
    return UserResponseDto.from(user);
  }

  @Patch(':id')
  @RequirePermission(Resource.user, Action.update, { scope: 'system' })
  @ApiOperation({
    summary: 'Activate or deactivate an account, or set its system role',
    description:
      'Deactivating an account ends its session. You cannot grant a system role stronger than your own.',
  })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  @ApiErrorResponse(
    404,
    'No such account or role (`USER_NOT_FOUND`, `ROLE_NOT_FOUND`)',
  )
  @ApiErrorResponse(
    409,
    'The last active superadmin cannot be removed (`LAST_SUPERADMIN`)',
  )
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
    @CurrentPrincipal() principal: Principal,
  ): Promise<UserResponseDto> {
    const user = await this.commandBus.execute<UpdateUserCommand, User>(
      new UpdateUserCommand(principal, id, dto),
    );
    return UserResponseDto.from(user);
  }

  @Patch(':id/profile')
  @AuthenticatedOnly()
  @ApiOperation({
    summary: "Change an account's username, email, password or phone numbers",
    description:
      'Your own account, or any account with the system-level `user:update` permission. ' +
      'Changing your own password needs `currentPassword`; an administrator changing someone else\'s does not. ' +
      'A new password ends every session of the account. ' +
      'A new phone number or second phone number is not applied: a code is sent to it and `phoneChallenge` / ' +
      '`secondaryPhoneChallenge` is returned; finish with `POST /users/:id/phone/confirm` or ' +
      '`POST /users/:id/secondary-phone/confirm`. The other fields, and removing the second number ' +
      '(`secondaryPhone: null`, which needs `currentPassword` from the owner), are applied at once.',
  })
  @ApiOkResponse({ type: UpdateUserProfileResponseDto })
  @ApiBadRequestErrors(
    'Invalid request, or `currentPassword` is missing or wrong (`CURRENT_PASSWORD_REQUIRED`, `INVALID_CURRENT_PASSWORD`)',
  )
  @ApiProtectedErrors()
  @ApiErrorResponse(404, 'No such account (`USER_NOT_FOUND`)')
  @ApiErrorResponse(
    409,
    'The username belongs to another account, or the phone number is already held by an account (`USERNAME_TAKEN`, `PHONE_TAKEN`)',
  )
  @ApiErrorResponse(
    429,
    'Code requested too often (`OTP_COOLDOWN`, `OTP_RATE_LIMITED`)',
  )
  async updateProfile(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserProfileDto,
    @CurrentPrincipal() principal: Principal,
    @Ip() ip: string,
  ): Promise<UpdateUserProfileResponseDto> {
    return this.commandBus.execute<
      UpdateUserProfileCommand,
      UpdateUserProfileResponseDto
    >(new UpdateUserProfileCommand(principal, id, dto, ip || null));
  }

  @Post(':id/phone/confirm')
  @AuthenticatedOnly()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Finish a phone number change with the code sent by SMS',
    description:
      'Send the same new phone number the code was sent to. Your own account, or any account with the system-level `user:update` permission.',
  })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiBadRequestErrors(
    'Invalid request, or the code is wrong, expired or used (`INVALID_OTP`)',
  )
  @ApiProtectedErrors()
  @ApiErrorResponse(404, 'No such account (`USER_NOT_FOUND`)')
  @ApiErrorResponse(
    409,
    'The phone number is now held by an account, this one included (`PHONE_TAKEN`)',
  )
  @ApiErrorResponse(429, 'Too many wrong codes (`OTP_ATTEMPTS_EXCEEDED`)')
  async confirmPhone(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmPhoneChangeDto,
    @CurrentPrincipal() principal: Principal,
  ): Promise<UserResponseDto> {
    const user = await this.commandBus.execute<ConfirmPhoneChangeCommand, User>(
      new ConfirmPhoneChangeCommand(principal, id, dto, 'primary'),
    );
    return UserResponseDto.from(user);
  }

  @Post(':id/secondary-phone/confirm')
  @AuthenticatedOnly()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Finish adding or replacing the second phone number with the code sent by SMS',
    description:
      'Send the same second phone number the code was sent to. Your own account, or any account with the system-level `user:update` permission.',
  })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiBadRequestErrors(
    'Invalid request, or the code is wrong, expired or used (`INVALID_OTP`)',
  )
  @ApiProtectedErrors()
  @ApiErrorResponse(404, 'No such account (`USER_NOT_FOUND`)')
  @ApiErrorResponse(
    409,
    'The phone number is now held by an account, this one included (`PHONE_TAKEN`)',
  )
  @ApiErrorResponse(429, 'Too many wrong codes (`OTP_ATTEMPTS_EXCEEDED`)')
  async confirmSecondaryPhone(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmPhoneChangeDto,
    @CurrentPrincipal() principal: Principal,
  ): Promise<UserResponseDto> {
    const user = await this.commandBus.execute<ConfirmPhoneChangeCommand, User>(
      new ConfirmPhoneChangeCommand(principal, id, dto, 'secondary'),
    );
    return UserResponseDto.from(user);
  }
}
