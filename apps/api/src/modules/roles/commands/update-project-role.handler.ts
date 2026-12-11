import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import type { Role } from '../entities/role.entity';
import { RoleNameTakenError } from '../../auth/errors/role-name-taken.error';
import { RoleNotFoundError } from '../../auth/errors/role-not-found.error';
import { SystemRoleImmutableError } from '../../auth/errors/system-role-immutable.error';
import { Action, Resource } from '../../auth/permissions';
import { UserRoleAssignmentRepository } from '../../user-role-assignments/repositories/user-role-assignment.repository';
import { RoleRepository } from '../repositories/role.repository';
import { UserRoleAssignmentService } from '../../user-role-assignments/services/user-role-assignment.service';
import { RolePermissionService } from '../services/role-permission.service';
import { ProjectNotFoundError } from '../../project/errors/project-not-found.error';
import { UpdateProjectRoleCommand } from './update-project-role.command';

@CommandHandler(UpdateProjectRoleCommand)
export class UpdateProjectRoleHandler implements ICommandHandler<UpdateProjectRoleCommand, Role> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly policy: AccessPolicyService,
    private readonly roles: RoleRepository,
    private readonly assignments: UserRoleAssignmentRepository,
    private readonly assignmentRules: UserRoleAssignmentService,
    private readonly rolePermissions: RolePermissionService,
  ) {}

  async execute({ actor, projectId, roleId, dto }: UpdateProjectRoleCommand): Promise<Role> {
    // Coarse gate before anything is loaded; the record itself (who created it) is checked once it is.
    this.policy.assertGrantIn(actor, Action.update, Resource.role, projectId);

    return this.dataSource.transaction(async (manager) => {
      if (!(await this.assignments.lockProject(projectId, manager))) throw new ProjectNotFoundError(projectId);

      const role = await this.roles.lockById(roleId, 'pessimistic_write', manager);
      if (!role || (role.projectId !== null && role.projectId !== projectId)) throw new RoleNotFoundError(roleId);
      if (role.isSystem || role.projectId === null) throw new SystemRoleImmutableError(role.name);
      this.policy.assertCan(actor, Action.update, Resource.role, { projectId, createdById: role.createdById });

      const current = this.assignmentRules.permissionsOf((await this.roles.findWithPermissions(roleId, manager)) ?? role);
      const next = dto.permissions ? await this.rolePermissions.resolveForProjectRole(manager, dto.permissions) : current;
      // Neither the old nor the new permissions may exceed the caller's own: no editing a role above your station.
      this.policy.assertCanGrant(actor, projectId, [...current, ...next]);

      if (dto.name !== undefined && dto.name !== role.name) {
        if (await this.roles.nameTakenInProject(projectId, dto.name, role.id, manager)) throw new RoleNameTakenError(dto.name);
        role.name = dto.name;
      }
      if (dto.description !== undefined) role.description = dto.description;
      await this.roles.save(role, manager);
      if (dto.permissions) await this.roles.replacePermissions(role.id, next, manager);

      const updated = await this.roles.findWithPermissions(role.id, manager);
      if (!updated) throw new Error('Role disappeared during update');
      return updated;
    });
  }
}
