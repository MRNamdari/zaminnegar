import { createdByCaller, type ResourceAccessDefinition } from '../auth/access/resource-access';
import { Resource } from '../auth/permissions';

/** A record is `own` for the user who created it. */
export const regionAccess: ResourceAccessDefinition = {
  resource: Resource.region,
  table: 'regions',
  idColumn: 'id',
  projectOf: (alias) => `${alias}.project_id`,
  ...createdByCaller,
};
