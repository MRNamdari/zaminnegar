import type { ResourceAccessDefinition } from '../auth/access/resource-access';
import { Resource } from '../auth/permissions';

/** An owner record is `own` for the user it belongs to. */
export const ownerAccess: ResourceAccessDefinition = {
  resource: Resource.owner,
  table: 'owners',
  idColumn: 'id',
  projectOf: (alias) => `${alias}.project_id`,
  ownedBy: (alias, user) => `${alias}.user_id = ${user}`,
  relationFromRequest: true,
};
