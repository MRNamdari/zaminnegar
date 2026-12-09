import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import { Role } from '../entities/role.entity';
import { Action, Resource } from '../../auth/permissions';
import { RoleRepository } from '../repositories/role.repository';
import { UserRoleAssignmentService } from '../../user-role-assignments/services/user-role-assignment.service';
import { ListProjectRolesQuery } from './list-project-roles.query';

@QueryHandler(ListProjectRolesQuery)
export class ListProjectRolesHandler implements IQueryHandler<ListProjectRolesQuery, Role[]> {
  constructor(
    private readonly policy: AccessPolicyService,
    private readonly roles: RoleRepository,
    private readonly assignmentRules: UserRoleAssignmentService,
  ) {}

  async execute({ actor, projectId }: ListProjectRolesQuery): Promise<Role[]> {
    const canReadRoles = this.policy.can(
      actor,
      Action.read,
      Resource.role,
      projectAttributes(Resource.role, projectId),
    );
    const canInviteInActiveProject =
      actor.activeProjectId === projectId &&
      this.policy.can(
        actor,
        Action.invite,
        Resource.member,
        projectAttributes(Resource.member, projectId),
      );

    if (!canReadRoles && !canInviteInActiveProject) {
      this.policy.assertCan(
        actor,
        Action.read,
        Resource.role,
        projectAttributes(Resource.role, projectId),
      );
    }

    const roles = await this.roles.listForProject(projectId);
    if (canReadRoles) return roles;

    return roles.filter((role) =>
      this.assignmentRules.permissionsOf(role).every(({ resource, action }) =>
        this.policy.can(
          actor,
          action,
          resource,
          projectAttributes(resource, projectId),
        ),
      ),
    );
  }
}
