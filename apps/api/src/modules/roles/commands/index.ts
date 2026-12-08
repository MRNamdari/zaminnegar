import { CreateProjectRoleHandler } from './create-project-role.handler';
import { DeleteProjectRoleHandler } from './delete-project-role.handler';
import { UpdateProjectRoleHandler } from './update-project-role.handler';

export const RoleCommandHandlers = [
  CreateProjectRoleHandler,
  DeleteProjectRoleHandler,
  UpdateProjectRoleHandler,
];
