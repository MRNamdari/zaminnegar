import { ApiProperty } from '@nestjs/swagger';
import { Expose, plainToInstance, Type } from 'class-transformer';
import type { Principal } from '../auth.types';
import { CurrentMembershipDto } from './current-membership.dto';
import { CurrentRoleAssignmentDto } from './current-role-assignment.dto';
import { PermissionDto } from './permission.dto';
import { RoleSummaryDto } from './role-summary.dto';

/** Who is signed in and everything they may do; the client can derive its UI from this. */
export class CurrentUserResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id!: string;

  @ApiProperty()
  @Expose()
  username!: string;

  @ApiProperty({ example: '+989123456789' })
  @Expose()
  phone!: string;

  @ApiProperty({ type: String, nullable: true, example: '+989123456789', description: 'Verified second phone number; null when there is none' })
  @Expose()
  secondaryPhone!: string | null;

  @ApiProperty({ type: String, format: 'email', nullable: true })
  @Expose()
  email!: string | null;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description:
      'The project chosen with PUT /auth/session/project; null until chosen',
  })
  @Expose()
  activeProjectId!: string | null;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: "The caller's owner record in the active project, if one exists",
  })
  @Expose()
  ownerId!: string | null;

  @ApiProperty({
    type: () => CurrentRoleAssignmentDto,
    isArray: true,
    description:
      'Every role the caller holds, in projects and on the system. `systemRole`, `systemPermissions` and `memberships` are views of this list',
  })
  @Expose()
  @Type(() => CurrentRoleAssignmentDto)
  assignments!: CurrentRoleAssignmentDto[];

  @ApiProperty({ type: () => RoleSummaryDto, nullable: true })
  @Expose()
  @Type(() => RoleSummaryDto)
  systemRole!: RoleSummaryDto | null;

  @ApiProperty({
    type: () => PermissionDto,
    isArray: true,
    description: 'Granted on every project',
  })
  @Expose()
  @Type(() => PermissionDto)
  systemPermissions!: PermissionDto[];

  @ApiProperty({ type: () => CurrentMembershipDto, isArray: true })
  @Expose()
  @Type(() => CurrentMembershipDto)
  memberships!: CurrentMembershipDto[];

  static from(principal: Principal): CurrentUserResponseDto {
    return plainToInstance(
      CurrentUserResponseDto,
      {
        ...principal.user,
        activeProjectId: principal.activeProjectId,
        ownerId: principal.ownerId,
        assignments: principal.assignments,
        systemRole: principal.systemRole,
        systemPermissions: principal.systemPermissions,
        memberships: [...principal.memberships].map(
          ([projectId, membership]) => ({
            projectId,
            role: membership.role,
            permissions: membership.permissions,
          }),
        ),
      },
      { excludeExtraneousValues: true },
    );
  }
}
