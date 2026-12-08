import { GetProjectRoleHandler } from './get-project-role.handler';
import { ListPermissionsHandler } from './list-permissions.handler';
import { ListProjectRolesHandler } from './list-project-roles.handler';
import { ListSystemRolesHandler } from './list-system-roles.handler';

export const RoleQueryHandlers = [
  GetProjectRoleHandler,
  ListPermissionsHandler,
  ListProjectRolesHandler,
  ListSystemRolesHandler,
];
