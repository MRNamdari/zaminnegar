import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import { RoleInUseError } from '../../auth/errors/role-in-use.error';
import { RoleNotFoundError } from '../../auth/errors/role-not-found.error';
import { SystemRoleImmutableError } from '../../auth/errors/system-role-immutable.error';
import { Action, Resource } from '../../auth/permissions';
import { UserRoleAssignmentRepository } from '../../user-role-assignments/repositories/user-role-assignment.repository';
import { RoleRepository } from '../repositories/role.repository';
import { UserRoleAssignmentService } from '../../user-role-assignments/services/user-role-assignment.service';
import { DeleteProjectRoleCommand } from './delete-project-role.command';

@CommandHandler(DeleteProjectRoleCommand)
export class DeleteProjectRoleHandler implements ICommandHandler<DeleteProjectRoleCommand, void> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly policy: AccessPolicyService,
    private readonly roles: RoleRepository,
    private readonly assignments: UserRoleAssignmentRepository,
    private readonly assignmentRules: UserRoleAssignmentService,
  ) {}

  async execute({ actor, projectId, roleId }: DeleteProjectRoleCommand): Promise<void> {
    this.policy.assertGrantIn(actor, Action.delete, Resource.role, projectId);

    await this.dataSource.transaction(async (manager) => {
      // The exclusive row lock serializes with role assignment, which takes a shared lock on the same row.
      const role = await this.roles.lockById(roleId, 'pessimistic_write', manager);
      if (!role || (role.projectId !== null && role.projectId !== projectId)) throw new RoleNotFoundError(roleId);
      if (role.isSystem || role.projectId === null) throw new SystemRoleImmutableError(role.name);
      this.policy.assertCan(actor, Action.delete, Resource.role, { projectId, createdById: role.createdById });

      const permissions = this.assignmentRules.permissionsOf((await this.roles.findWithPermissions(roleId, manager)) ?? role);
      this.policy.assertCanGrant(actor, projectId, permissions);
      if (await this.assignments.roleInUse(roleId, manager)) throw new RoleInUseError(role.name);

      await this.roles.deleteById(roleId, manager);
    });
  }
}
