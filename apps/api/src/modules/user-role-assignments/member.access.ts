import type { ResourceAccessDefinition } from '../auth/access/resource-access';
import { Resource } from '../auth/permissions';

/** A member (a project role assignment) is `own` for the user it assigns the role to. */
export const memberAccess: ResourceAccessDefinition = {
  resource: Resource.member,
  table: 'user_role_assignments',
  idColumn: 'id',
  projectOf: (alias) => `${alias}.project_id`,
  ownedBy: (alias, user) => `${alias}.user_id = ${user}`,
  ownedByAttributes: ({ userId }, principal) => userId === principal.user.id,
};
