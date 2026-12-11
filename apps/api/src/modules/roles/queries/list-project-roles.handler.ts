import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import { Role } from '../entities/role.entity';
import { Action, Resource, Target } from '../../auth/permissions';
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
    const canReadRoles = this.policy.hasGrantIn(actor, Action.read, Resource.role, projectId);
    const canInviteInActiveProject =
      actor.activeProjectId === projectId &&
      this.policy.can(
        actor,
        Action.invite,
        Resource.member,
        projectAttributes(Resource.member, projectId),
      );

    if (!canReadRoles && !canInviteInActiveProject) {
      this.policy.assertGrantIn(actor, Action.read, Resource.role, projectId);
    }

    // Someone who may only grant roles (not read them) is offered every role they could grant, whoever made it.
    const readScope = canReadRoles
      ? this.policy.queryScope(actor, Action.read, Resource.role, [projectId])
      : { resource: Resource.role, action: Action.read, userId: actor.user.id, grants: [{ target: Target.any, projectIds: [projectId] }] };
    const roles = await this.roles.listForProject(projectId, readScope);
    if (canReadRoles) return roles;

    return roles.filter((role) =>
      this.policy.canGrant(actor, projectId, this.assignmentRules.permissionsOf(role)),
    );
  }
}
