import { AssignProjectRoleHandler } from './assign-project-role.handler';
import { ChangeProjectRoleHandler } from './change-project-role.handler';
import { RevokeProjectRoleHandler } from './revoke-project-role.handler';

export const UserRoleAssignmentCommandHandlers = [
  AssignProjectRoleHandler,
  ChangeProjectRoleHandler,
  RevokeProjectRoleHandler,
];
