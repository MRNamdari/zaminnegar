import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { Principal } from '../../auth/auth.types';
import { CreateProjectRoleCommand } from '../commands/create-project-role.command';
import { DeleteProjectRoleCommand } from '../commands/delete-project-role.command';
import { UpdateProjectRoleCommand } from '../commands/update-project-role.command';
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
import { CreateRoleDto } from '../dto/create-role.dto';
import { RoleResponseDto } from '../dto/role-response.dto';
import { UpdateRoleDto } from '../dto/update-role.dto';
import { Role } from '../entities/role.entity';
import { NoActiveProjectError } from '../../auth/errors/no-active-project.error';
import { Action, Resource } from '../../auth/permissions';
import { GetProjectRoleQuery } from '../queries/get-project-role.query';
import { ListProjectRolesQuery } from '../queries/list-project-roles.query';

/** The roles assignable in one project: the shared predefined project roles plus this project's own custom roles. */
@ApiTags('roles')
@ApiSessionAuth()
@Controller('project/roles')
export class ProjectRolesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  @AuthenticatedOnly()
  @ApiQuery({
    name: 'projectId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Defaults to the active project.',
  })
  @ApiOperation({
    summary: 'List the roles assignable in a project',
    description:
      'Requires `role:read` in the project, or `member:invite` in the active project. In the latter case, only roles the caller may assign are returned.',
  })
  @ApiOkResponse({ type: RoleResponseDto, isArray: true })
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  @ApiErrorResponse(
    404,
    'No such project, or not one of yours (`RESOURCE_NOT_FOUND`)',
  )
  @ApiErrorResponse(409, 'No active project (`NO_ACTIVE_PROJECT`)')
  async list(
    @Query('projectId', new ParseUUIDPipe({ optional: true }))
    requestedProjectId: string | undefined,
    @CurrentPrincipal() principal: Principal,
  ): Promise<RoleResponseDto[]> {
    const projectId = this.resolveProjectId(requestedProjectId, principal);
    const roles = await this.queryBus.execute<ListProjectRolesQuery, Role[]>(
      new ListProjectRolesQuery(principal, projectId),
    );
    return roles.map((role) => RoleResponseDto.from(role));
  }

  @Get(':roleId')
  @RequirePermission(Resource.role, Action.read, { scope: 'query' })
  @ApiQuery({
    name: 'projectId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Defaults to the active project.',
  })
  @ApiOperation({ summary: 'Get a role of a project' })
  @ApiOkResponse({ type: RoleResponseDto })
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  @ApiErrorResponse(
    404,
    'No such project or role (`RESOURCE_NOT_FOUND`, `ROLE_NOT_FOUND`)',
  )
  @ApiErrorResponse(409, 'No active project (`NO_ACTIVE_PROJECT`)')
  async get(
    @Query('projectId', new ParseUUIDPipe({ optional: true }))
    requestedProjectId: string | undefined,
    @Param('roleId', ParseUUIDPipe) roleId: string,
    @CurrentPrincipal() principal: Principal,
  ): Promise<RoleResponseDto> {
    const projectId = this.resolveProjectId(requestedProjectId, principal);
    const role = await this.queryBus.execute<GetProjectRoleQuery, Role>(
      new GetProjectRoleQuery(principal, projectId, roleId),
    );
    return RoleResponseDto.from(role);
  }

  @Post()
  @RequirePermission(Resource.role, Action.create, { scope: 'query' })
  @ApiQuery({
    name: 'projectId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Defaults to the active project.',
  })
  @ApiOperation({
    summary: 'Create a custom role in a project',
    description:
      'The role belongs to this project only. It can hold only permissions that you hold in this project yourself.',
  })
  @ApiCreatedResponse({ type: RoleResponseDto })
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  @ApiErrorResponse(
    404,
    'No such project (`RESOURCE_NOT_FOUND`, `PROJECT_NOT_FOUND`)',
  )
  @ApiErrorResponse(
    409,
    'No active project (`NO_ACTIVE_PROJECT`), or a role with this name exists in the project (`ROLE_NAME_TAKEN`)',
  )
  @ApiErrorResponse(
    422,
    'A permission does not exist or cannot be held by a project role (`PERMISSION_NOT_GRANTABLE`)',
  )
  async create(
    @Query('projectId', new ParseUUIDPipe({ optional: true }))
    requestedProjectId: string | undefined,
    @Body() dto: CreateRoleDto,
    @CurrentPrincipal() principal: Principal,
  ): Promise<RoleResponseDto> {
    const projectId = this.resolveProjectId(requestedProjectId, principal);
    const role = await this.commandBus.execute<CreateProjectRoleCommand, Role>(
      new CreateProjectRoleCommand(principal, projectId, dto),
    );
    return RoleResponseDto.from(role);
  }

  @Patch(':roleId')
  @RequirePermission(Resource.role, Action.update, { scope: 'query' })
  @ApiQuery({
    name: 'projectId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Defaults to the active project.',
  })
  @ApiOperation({
    summary: 'Update a custom role',
    description:
      'Predefined roles cannot be changed. Changes apply to its members immediately.',
  })
  @ApiOkResponse({ type: RoleResponseDto })
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  @ApiErrorResponse(
    404,
    'No such project or role (`RESOURCE_NOT_FOUND`, `PROJECT_NOT_FOUND`, `ROLE_NOT_FOUND`)',
  )
  @ApiErrorResponse(
    409,
    'No active project (`NO_ACTIVE_PROJECT`), name taken (`ROLE_NAME_TAKEN`) or predefined role (`SYSTEM_ROLE_IMMUTABLE`)',
  )
  @ApiErrorResponse(
    422,
    'A permission does not exist or cannot be held by a project role (`PERMISSION_NOT_GRANTABLE`)',
  )
  async update(
    @Query('projectId', new ParseUUIDPipe({ optional: true }))
    requestedProjectId: string | undefined,
    @Param('roleId', ParseUUIDPipe) roleId: string,
    @Body() dto: UpdateRoleDto,
    @CurrentPrincipal() principal: Principal,
  ): Promise<RoleResponseDto> {
    const projectId = this.resolveProjectId(requestedProjectId, principal);
    const role = await this.commandBus.execute<UpdateProjectRoleCommand, Role>(
      new UpdateProjectRoleCommand(principal, projectId, roleId, dto),
    );
    return RoleResponseDto.from(role);
  }

  @Delete(':roleId')
  @RequirePermission(Resource.role, Action.delete, { scope: 'query' })
  @ApiQuery({
    name: 'projectId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Defaults to the active project.',
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a custom role that no member holds' })
  @ApiNoContentResponse()
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  @ApiErrorResponse(
    404,
    'No such project or role (`RESOURCE_NOT_FOUND`, `PROJECT_NOT_FOUND`, `ROLE_NOT_FOUND`)',
  )
  @ApiErrorResponse(
    409,
    'No active project (`NO_ACTIVE_PROJECT`), predefined role (`SYSTEM_ROLE_IMMUTABLE`) or still assigned (`ROLE_IN_USE`)',
  )
  async remove(
    @Query('projectId', new ParseUUIDPipe({ optional: true }))
    requestedProjectId: string | undefined,
    @Param('roleId', ParseUUIDPipe) roleId: string,
    @CurrentPrincipal() principal: Principal,
  ): Promise<void> {
    const projectId = this.resolveProjectId(requestedProjectId, principal);
    await this.commandBus.execute<DeleteProjectRoleCommand, void>(
      new DeleteProjectRoleCommand(principal, projectId, roleId),
    );
  }

  private resolveProjectId(
    requestedProjectId: string | undefined,
    principal: Principal,
  ): string {
    const projectId = requestedProjectId ?? principal.activeProjectId;
    if (!projectId) throw new NoActiveProjectError();
    return projectId;
  }
}
