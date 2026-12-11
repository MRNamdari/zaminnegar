import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import { MemberResponseDto } from '../dto/member-response.dto';
import { Action, Resource } from '../../auth/permissions';
import { UserRoleAssignmentRepository } from '../repositories/user-role-assignment.repository';
import { ListProjectRoleAssignmentsQuery } from './list-project-role-assignments.query';

@QueryHandler(ListProjectRoleAssignmentsQuery)
export class ListProjectRoleAssignmentsHandler
  implements IQueryHandler<ListProjectRoleAssignmentsQuery, MemberResponseDto[]>
{
  constructor(
    private readonly policy: AccessPolicyService,
    private readonly assignments: UserRoleAssignmentRepository,
  ) {}

  async execute({ actor, projectId }: ListProjectRoleAssignmentsQuery): Promise<MemberResponseDto[]> {
    const scope = this.policy.queryScope(actor, Action.read, Resource.member, [projectId]);
    if (scope.grants.length === 0)
      this.policy.assertCan(actor, Action.read, Resource.member, projectAttributes(Resource.member, projectId)); // throws the right refusal
    const rows = await this.assignments.listByProject(projectId, scope);
    // Attribute-level: each row keeps only the fields the caller may read (contact details: own row or system level).
    return rows.map((row) =>
      MemberResponseDto.from(row, this.policy.permittedFields(actor, Action.read, Resource.member, { projectId, userId: row.userId })),
    );
  }
}
