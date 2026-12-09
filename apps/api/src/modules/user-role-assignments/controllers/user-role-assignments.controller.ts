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
import { AssignProjectRoleCommand } from '../commands/assign-project-role.command';
import { ChangeProjectRoleCommand } from '../commands/change-project-role.command';
import { RevokeProjectRoleCommand } from '../commands/revoke-project-role.command';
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
import { AddMemberDto } from '../dto/add-member.dto';
import { MemberResponseDto } from '../dto/member-response.dto';
import { ProjectInviteCandidateDto } from '../dto/project-invite-candidate.dto';
import { UpdateMemberDto } from '../dto/update-member.dto';
import { NoActiveProjectError } from '../../auth/errors/no-active-project.error';
import { Action, Resource } from '../../auth/permissions';
import { ListProjectRoleAssignmentsQuery } from '../queries/list-project-role-assignments.query';
import { ListProjectInviteCandidatesQuery } from '../queries/list-project-invite-candidates.query';

/**
 * A project role assignment (`user_role_assignments` with a project) is how a user gets a project role, and every
 * assignment names exactly one role. The same user can hold different roles in different projects. The routes keep
 * their original `members` names.
 */
@ApiTags('project-members')
@ApiSessionAuth()
@Controller('project/members')
export class UserRoleAssignmentsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  @RequirePermission(Resource.member, Action.read, { scope: 'query' })
  @ApiQuery({
    name: 'projectId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Defaults to the active project.',
  })
  @ApiOperation({
    summary: 'List the members of a project',
    description:
      'Contact details are included only for yourself and for system-level callers.',
  })
  @ApiOkResponse({ type: MemberResponseDto, isArray: true })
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
  ): Promise<MemberResponseDto[]> {
    const projectId = this.resolveProjectId(requestedProjectId, principal);
    return this.queryBus.execute<ListProjectRoleAssignmentsQuery, MemberResponseDto[]>(
      new ListProjectRoleAssignmentsQuery(principal, projectId),
    );
  }

  @Get('available')
  @RequirePermission(Resource.member, Action.invite, { scope: 'query' })
  @ApiQuery({
    name: 'projectId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Defaults to the active project.',
  })
  @ApiOperation({
    summary: 'List accounts that can be added to a project',
    description:
      'Returns usernames of active, phone-verified accounts that are not already project members. Requires `member:invite` in the project.',
  })
  @ApiOkResponse({ type: ProjectInviteCandidateDto, isArray: true })
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  @ApiErrorResponse(
    404,
    'No such project, or not one of yours (`RESOURCE_NOT_FOUND`)',
  )
  @ApiErrorResponse(409, 'No active project (`NO_ACTIVE_PROJECT`)')
  async listAvailable(
    @Query('projectId', new ParseUUIDPipe({ optional: true }))
    requestedProjectId: string | undefined,
    @CurrentPrincipal() principal: Principal,
  ): Promise<ProjectInviteCandidateDto[]> {
    const projectId = this.resolveProjectId(requestedProjectId, principal);
    return this.queryBus.execute<
      ListProjectInviteCandidatesQuery,
      ProjectInviteCandidateDto[]
    >(new ListProjectInviteCandidatesQuery(principal, projectId));
  }

  @Post()
  @RequirePermission(Resource.member, Action.invite, { scope: 'query' })
  @ApiQuery({
    name: 'projectId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Defaults to the active project.',
  })
  @ApiOperation({
    summary: 'Add a user to a project with a role',
    description:
      'You can assign only roles whose permissions you hold in this project yourself.',
  })
  @ApiCreatedResponse({ type: MemberResponseDto })
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  @ApiErrorResponse(
    404,
    'No such project, role or user (`RESOURCE_NOT_FOUND`, `PROJECT_NOT_FOUND`, `ROLE_NOT_FOUND`, `USER_NOT_FOUND`)',
  )
  @ApiErrorResponse(
    409,
    'No active project (`NO_ACTIVE_PROJECT`) or already a member (`MEMBER_ALREADY_EXISTS`)',
  )
  async add(
    @Query('projectId', new ParseUUIDPipe({ optional: true }))
    requestedProjectId: string | undefined,
    @Body() dto: AddMemberDto,
    @CurrentPrincipal() principal: Principal,
  ): Promise<MemberResponseDto> {
    const projectId = this.resolveProjectId(requestedProjectId, principal);
    return this.commandBus.execute<AssignProjectRoleCommand, MemberResponseDto>(
      new AssignProjectRoleCommand(principal, projectId, dto),
    );
  }

  @Patch(':userId')
  @RequirePermission(Resource.member, Action.update, { scope: 'query' })
  @ApiQuery({
    name: 'projectId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Defaults to the active project.',
  })
  @ApiOperation({
    summary: 'Change the role of a member',
    description:
      'You can neither assign a role stronger than your own nor change a member who holds one. The last project owner cannot be demoted, and the predefined `owner` role cannot be assigned by hand: it follows the owner records.',
  })
  @ApiOkResponse({ type: MemberResponseDto })
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  @ApiErrorResponse(
    404,
    'No such project, member or role (`RESOURCE_NOT_FOUND`, `PROJECT_NOT_FOUND`, `MEMBER_NOT_FOUND`, `ROLE_NOT_FOUND`)',
  )
  @ApiErrorResponse(
    409,
    'No active project (`NO_ACTIVE_PROJECT`), the project would be left without a project owner (`LAST_OWNER`) or the member holds the owner role of an owner record (`OWNER_ROLE_MANAGED`)',
  )
  async changeRole(
    @Query('projectId', new ParseUUIDPipe({ optional: true }))
    requestedProjectId: string | undefined,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: UpdateMemberDto,
    @CurrentPrincipal() principal: Principal,
  ): Promise<MemberResponseDto> {
    const projectId = this.resolveProjectId(requestedProjectId, principal);
    return this.commandBus.execute<ChangeProjectRoleCommand, MemberResponseDto>(
      new ChangeProjectRoleCommand(principal, projectId, userId, dto),
    );
  }

  /** Authorized in the handler, because leaving a project (your own membership) needs no permission at all. */
  @Delete(':userId')
  @AuthenticatedOnly()
  @ApiQuery({
    name: 'projectId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Defaults to the active project.',
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a member, or leave the project yourself' })
  @ApiNoContentResponse()
  @ApiBadRequestErrors()
  @ApiProtectedErrors()
  @ApiErrorResponse(
    404,
    'No such project or member (`PROJECT_NOT_FOUND`, `MEMBER_NOT_FOUND`)',
  )
  @ApiErrorResponse(
    409,
    'No active project (`NO_ACTIVE_PROJECT`), the project would be left without a project owner (`LAST_OWNER`) or the member holds the owner role of an owner record (`OWNER_ROLE_MANAGED`)',
  )
  async remove(
    @Query('projectId', new ParseUUIDPipe({ optional: true }))
    requestedProjectId: string | undefined,
    @Param('userId', ParseUUIDPipe) userId: string,
    @CurrentPrincipal() principal: Principal,
  ): Promise<void> {
    const projectId = this.resolveProjectId(requestedProjectId, principal);
    await this.commandBus.execute<RevokeProjectRoleCommand, void>(
      new RevokeProjectRoleCommand(principal, projectId, userId),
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
