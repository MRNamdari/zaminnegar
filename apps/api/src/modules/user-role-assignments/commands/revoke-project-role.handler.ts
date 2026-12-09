import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import { MemberNotFoundError } from '../../auth/errors/member-not-found.error';
import { OwnerRoleManagedError } from '../../auth/errors/owner-role-managed.error';
import { Action, Resource } from '../../auth/permissions';
import { UserRoleAssignmentRepository } from '../repositories/user-role-assignment.repository';
import { RoleRepository } from '../../roles/repositories/role.repository';
import { UserRoleAssignmentService } from '../services/user-role-assignment.service';
import { RevokeProjectRoleCommand } from './revoke-project-role.command';

/** Removes a member, or lets a member leave: the built-in "own assignment" rule allows the latter without any permission. */
@CommandHandler(RevokeProjectRoleCommand)
export class RevokeProjectRoleHandler implements ICommandHandler<RevokeProjectRoleCommand, void> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly policy: AccessPolicyService,
    private readonly roles: RoleRepository,
    private readonly assignments: UserRoleAssignmentRepository,
    private readonly assignmentRules: UserRoleAssignmentService,
  ) {}

  async execute({ actor, projectId, userId }: RevokeProjectRoleCommand): Promise<void> {
    this.policy.assertCan(actor, Action.delete, Resource.member, { projectId, userId });

    await this.dataSource.transaction(async (manager) => {
      await this.assignments.lockProjectAssignments(projectId, manager);
      const current = await this.assignments.findInProject(projectId, userId, manager);
      if (!current) throw new MemberNotFoundError();
      if (this.assignmentRules.isOwnerRole({ name: current.roleName, isSystem: current.roleIsSystem, projectId: null })) {
        throw new OwnerRoleManagedError();
      }

      if (userId !== actor.user.id) {
        const role = await this.roles.findWithPermissions(current.roleId, manager);
        this.policy.assertCanGrant(actor, projectId, role ? this.assignmentRules.permissionsOf(role) : []);
      }
      await this.assignmentRules.assertProjectOwnerRemainsAfterLeaving(manager, projectId, current.roleId);
      await this.assignments.removeFromProject(projectId, userId, manager);
    });
  }
}
