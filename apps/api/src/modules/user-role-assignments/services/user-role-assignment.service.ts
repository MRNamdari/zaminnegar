import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { Role } from '../../roles/entities/role.entity';
import { LastOwnerError } from '../../auth/errors/last-owner.error';
import { RoleNotAssignableError } from '../../auth/errors/role-not-assignable.error';
import { RoleNotFoundError } from '../../auth/errors/role-not-found.error';
import {
  parsePermission,
  ProjectRoleName,
  RoleScope,
  type PermissionRef,
} from '../../auth/permissions';
import { UserRoleAssignmentRepository } from '../repositories/user-role-assignment.repository';
import { RoleRepository } from '../../roles/repositories/role.repository';

/** Rules about who may hold which role, in a project or on the system, that more than one handler needs. */
@Injectable()
export class UserRoleAssignmentService {
  constructor(
    private readonly roles: RoleRepository,
    private readonly assignments: UserRoleAssignmentRepository,
  ) {}

  /** Makes `userId` the project owner of a freshly created project. Call inside the transaction that creates the project. */
  async assignProjectOwner(
    manager: EntityManager,
    projectId: string,
    userId: string,
  ): Promise<void> {
    const role = await this.requirePredefinedProjectRole(
      manager,
      ProjectRoleName.projectOwner,
    );
    await this.assignments.insertInProject(projectId, userId, role.id, manager);
  }

  /**
   * Gives `userId` the predefined `owner` role in `projectId`, the role of every user that has an owner record there.
   * Returns false when the user already holds a role in the project (the existing role is left untouched).
   */
  async assignOwnerRole(
    manager: EntityManager,
    projectId: string,
    userId: string,
  ): Promise<boolean> {
    const role = await this.requirePredefinedProjectRole(
      manager,
      ProjectRoleName.owner,
    );
    return this.assignments.insertInProject(projectId, userId, role.id, manager);
  }

  /** Takes the `owner` role of `projectId` away from `userId`; any other role the user holds there stays. */
  async revokeOwnerRole(
    manager: EntityManager,
    projectId: string,
    userId: string,
  ): Promise<void> {
    const role = await this.requirePredefinedProjectRole(
      manager,
      ProjectRoleName.owner,
    );
    await this.assignments.removeRoleFromProject(
      projectId,
      userId,
      role.id,
      manager,
    );
  }

  /**
   * Locks and returns a role that may be assigned in `projectId` by staff: a project role that is predefined or
   * belongs to this very project. Any other role, including one of another project, is reported as not found. The
   * predefined `owner` role is managed by the owner records and is not assignable by hand. The shared lock stops the
   * role from being deleted while the assignment commits.
   */
  async requireAssignableRole(
    manager: EntityManager,
    projectId: string,
    roleId: string,
  ): Promise<Role> {
    const role = await this.roles.lockById(roleId, 'pessimistic_read', manager);
    if (!role || (role.projectId !== null && role.projectId !== projectId))
      throw new RoleNotFoundError(roleId);
    if (role.scope !== RoleScope.project || this.isOwnerRole(role))
      throw new RoleNotAssignableError();
    role.permissions =
      (await this.roles.findWithPermissions(roleId, manager))?.permissions ??
      [];
    return role;
  }

  /** Is this the predefined role that every owner record's user holds? */
  isOwnerRole(role: Pick<Role, 'name' | 'isSystem' | 'projectId'>): boolean {
    return (
      role.name === ProjectRoleName.owner &&
      role.isSystem &&
      role.projectId === null
    );
  }

  /** Throws when removing or demoting a holder of `roleId` would leave the project without a project owner. */
  async assertProjectOwnerRemainsAfterLeaving(
    manager: EntityManager,
    projectId: string,
    roleId: string,
  ): Promise<void> {
    const projectOwner = await this.roles.findPredefined(
      ProjectRoleName.projectOwner,
      RoleScope.project,
      manager,
    );
    if (!projectOwner || projectOwner.id !== roleId) return;
    if (
      (await this.assignments.countWithRoleInProject(
        projectId,
        projectOwner.id,
        manager,
      )) <= 1
    )
      throw new LastOwnerError();
  }

  permissionsOf(role: Role): PermissionRef[] {
    return (role.permissions ?? []).flatMap(
      (p) => parsePermission(p.resource, p.action, p.target) ?? [],
    );
  }

  private async requirePredefinedProjectRole(
    manager: EntityManager,
    name: string,
  ): Promise<Role> {
    const role = await this.roles.findPredefined(
      name,
      RoleScope.project,
      manager,
    );
    if (!role)
      throw new Error(
        `Predefined role "${name}" is missing; run the migrations`,
      );
    return role;
  }
}
