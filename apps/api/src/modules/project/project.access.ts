import type { ResourceAccessDefinition } from '../auth/access/resource-access';
import { Resource } from '../auth/permissions';

/** A project is `own` for the users that hold a role in it. */
export const projectAccess: ResourceAccessDefinition = {
  resource: Resource.project,
  table: 'projects',
  idColumn: 'id',
  projectOf: (alias) => `${alias}.id`,
  ownedBy: (alias, user) =>
    `EXISTS (SELECT 1 FROM user_role_assignments own_ura WHERE own_ura.project_id = ${alias}.id AND own_ura.user_id = ${user})`,
  ownedByAttributes: ({ id }, principal) =>
    typeof id === 'string' && principal.memberships.has(id),
};
