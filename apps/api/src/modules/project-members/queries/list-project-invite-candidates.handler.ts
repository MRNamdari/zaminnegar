import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import { ProjectInviteCandidateDto } from '../dto/project-invite-candidate.dto';
import { Action, Resource } from '../../auth/permissions';
import { UserRepository } from '../../users/repositories/user.repository';
import { ListProjectInviteCandidatesQuery } from './list-project-invite-candidates.query';

@QueryHandler(ListProjectInviteCandidatesQuery)
export class ListProjectInviteCandidatesHandler
  implements IQueryHandler<ListProjectInviteCandidatesQuery, ProjectInviteCandidateDto[]>
{
  constructor(
    private readonly policy: AccessPolicyService,
    private readonly users: UserRepository,
  ) {}

  async execute({
    actor,
    projectId,
  }: ListProjectInviteCandidatesQuery): Promise<ProjectInviteCandidateDto[]> {
    this.policy.assertCan(
      actor,
      Action.invite,
      Resource.member,
      projectAttributes(Resource.member, projectId),
    );

    const candidates = await this.users.findProjectInviteCandidates(projectId);
    return candidates.map(ProjectInviteCandidateDto.from);
  }
}
