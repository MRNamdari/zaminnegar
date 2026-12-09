import {
  Body,
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiBadRequestErrors } from '../decorators/api-error-responses.decorator';
import { Public } from '../decorators/access.decorators';
import { LoginMethodsRequestDto } from '../dto/login-methods-request.dto';
import { LoginMethodsResponseDto } from '../dto/login-methods-response.dto';
import { DetermineLoginMethodsQuery } from '../queries/determine-login-methods.query';

@ApiTags('auth')
@Controller('auth/login')
export class LoginMethodsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Post('methods')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Determine the available sign-in methods for a username',
    description:
      'Returns password and one-time-code availability. This endpoint reveals whether a username is registered and which sign-in methods it may use.',
  })
  @ApiOkResponse({ type: LoginMethodsResponseDto })
  @ApiBadRequestErrors()
  determine(
    @Body() dto: LoginMethodsRequestDto,
  ): Promise<LoginMethodsResponseDto> {
    return this.queryBus.execute<
      DetermineLoginMethodsQuery,
      LoginMethodsResponseDto
    >(
      new DetermineLoginMethodsQuery(dto.username),
    );
  }
}
