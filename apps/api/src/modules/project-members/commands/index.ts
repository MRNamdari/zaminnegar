import { AddProjectMemberHandler } from './add-project-member.handler';
import { ChangeMemberRoleHandler } from './change-member-role.handler';
import { RemoveProjectMemberHandler } from './remove-project-member.handler';

export const ProjectMemberCommandHandlers = [
  AddProjectMemberHandler,
  ChangeMemberRoleHandler,
  RemoveProjectMemberHandler,
];
