import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import { MemberResponseDto } from '../dto/member-response.dto';
import { MemberAlreadyExistsError } from '../../auth/errors/member-already-exists.error';
import { UserNotFoundError } from '../../auth/errors/user-not-found.error';
import { Action, Resource } from '../../auth/permissions';
import { UserRoleAssignmentRepository, type ProjectAssignmentRow } from '../repositories/user-role-assignment.repository';
import { UserRepository } from '../../users/repositories/user.repository';
import { UserRoleAssignmentService } from '../services/user-role-assignment.service';
import { ProjectNotFoundError } from '../../project/errors/project-not-found.error';
import { AssignProjectRoleCommand } from './assign-project-role.command';

/** Gives a user a role in a project (the endpoint is still called "add a member"). */
@CommandHandler(AssignProjectRoleCommand)
export class AssignProjectRoleHandler implements ICommandHandler<AssignProjectRoleCommand, MemberResponseDto> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly policy: AccessPolicyService,
    private readonly users: UserRepository,
    private readonly assignments: UserRoleAssignmentRepository,
    private readonly assignmentRules: UserRoleAssignmentService,
  ) {}

  async execute({ actor, projectId, dto }: AssignProjectRoleCommand): Promise<MemberResponseDto> {
    this.policy.assertCan(actor, Action.invite, Resource.member, projectAttributes(Resource.member, projectId));

    return this.dataSource.transaction(async (manager) => {
      if (!(await this.assignments.lockProject(projectId, manager))) throw new ProjectNotFoundError(projectId);

      // The role comes from the database and must belong to this project (or be predefined): never trusted as sent.
      const role = await this.assignmentRules.requireAssignableRole(manager, projectId, dto.roleId);
      this.policy.assertCanGrant(actor, projectId, this.assignmentRules.permissionsOf(role));

      const user = await this.users.findUsable({ kind: 'username', username: dto.username }, manager);
      if (!user) throw new UserNotFoundError();

      if (!(await this.assignments.insertInProject(projectId, user.id, role.id, manager))) throw new MemberAlreadyExistsError();
      const created = await this.assignments.findInProject(projectId, user.id, manager);
      if (!created) throw new Error('Role assignment was not stored');
      return this.view(actor, projectId, created);
    });
  }

  /** Attribute-level: the caller gets only the fields of the new member that they may read. */
  private view(actor: AssignProjectRoleCommand['actor'], projectId: string, row: ProjectAssignmentRow): MemberResponseDto {
    return MemberResponseDto.from(row, this.policy.permittedFields(actor, Action.read, Resource.member, { projectId, userId: row.userId }));
  }
}
