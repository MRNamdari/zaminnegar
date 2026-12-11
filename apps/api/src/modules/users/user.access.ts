import type { ResourceAccessDefinition } from '../auth/access/resource-access';
import { Resource } from '../auth/permissions';

/** A user account is `own` for the user themselves. Accounts belong to no project. */
export const userAccess: ResourceAccessDefinition = {
  resource: Resource.user,
  table: 'users',
  idColumn: 'id',
  ownedBy: (alias, user) => `${alias}.id = ${user}`,
  ownedByAttributes: ({ id }, principal) => id === principal.user.id,
};
