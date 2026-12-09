import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import { MemberResponseDto } from '../dto/member-response.dto';
import { MemberNotFoundError } from '../../auth/errors/member-not-found.error';
import { OwnerRoleManagedError } from '../../auth/errors/owner-role-managed.error';
import { Action, Resource } from '../../auth/permissions';
import { UserRoleAssignmentRepository } from '../repositories/user-role-assignment.repository';
import { RoleRepository } from '../../roles/repositories/role.repository';
import { UserRoleAssignmentService } from '../services/user-role-assignment.service';
import { ProjectNotFoundError } from '../../project/errors/project-not-found.error';
import { ChangeProjectRoleCommand } from './change-project-role.command';

@CommandHandler(ChangeProjectRoleCommand)
export class ChangeProjectRoleHandler implements ICommandHandler<ChangeProjectRoleCommand, MemberResponseDto> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly policy: AccessPolicyService,
    private readonly roles: RoleRepository,
    private readonly assignments: UserRoleAssignmentRepository,
    private readonly assignmentRules: UserRoleAssignmentService,
  ) {}

  async execute({ actor, projectId, userId, dto }: ChangeProjectRoleCommand): Promise<MemberResponseDto> {
    // Record-level check against the member being changed, and attribute-level: only `roleId` is writable.
    const record = { projectId, userId };
    this.policy.assertCan(actor, Action.update, Resource.member, record);
    this.policy.assertWritable(actor, Action.update, Resource.member, record, ['roleId']);

    return this.dataSource.transaction(async (manager) => {
      if (!(await this.assignments.lockProject(projectId, manager))) throw new ProjectNotFoundError(projectId);
      await this.assignments.lockProjectAssignments(projectId, manager);

      const current = await this.assignments.findInProject(projectId, userId, manager);
      if (!current) throw new MemberNotFoundError();
      // Owners hold their role because of their owner record, not because staff gave it to them.
      if (this.assignmentRules.isOwnerRole({ name: current.roleName, isSystem: current.roleIsSystem, projectId: null })) {
        throw new OwnerRoleManagedError();
      }

      const newRole = await this.assignmentRules.requireAssignableRole(manager, projectId, dto.roleId);
      this.policy.assertCanGrant(actor, projectId, this.assignmentRules.permissionsOf(newRole));
      // You cannot change someone whose current role holds powers you lack (a manager cannot demote a project owner).
      const currentRole = await this.roles.findWithPermissions(current.roleId, manager);
      this.policy.assertCanGrant(actor, projectId, currentRole ? this.assignmentRules.permissionsOf(currentRole) : []);

      if (newRole.id !== current.roleId) {
        await this.assignmentRules.assertProjectOwnerRemainsAfterLeaving(manager, projectId, current.roleId);
        await this.assignments.updateRoleInProject(projectId, userId, newRole.id, manager);
      }
      const updated = await this.assignments.findInProject(projectId, userId, manager);
      if (!updated) throw new MemberNotFoundError();
      return MemberResponseDto.from(
        updated,
        this.policy.permittedFields(actor, Action.read, Resource.member, { projectId, userId }),
      );
    });
  }
}
