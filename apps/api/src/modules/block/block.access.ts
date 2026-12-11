import { createdByCaller, type ResourceAccessDefinition } from '../auth/access/resource-access';
import { Resource } from '../auth/permissions';

/** A record is `own` for the user who created it. */
export const blockAccess: ResourceAccessDefinition = {
  resource: Resource.block,
  table: 'blocks',
  idColumn: 'id',
  projectOf: (alias) => `${alias}.project_id`,
  ...createdByCaller,
};
