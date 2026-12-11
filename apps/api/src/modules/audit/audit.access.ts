import type { ResourceAccessDefinition } from '../auth/access/resource-access';
import { Resource } from '../auth/permissions';

/**
 * A log entry is `own` for the user who made the change. Entries of records that belong to no project (accounts)
 * have no `projectId`, so only a grant that is not pinned to projects, i.e. a system role's, reaches them.
 */
export const auditAccess: ResourceAccessDefinition = {
  resource: Resource.audit,
  table: 'audit_logs',
  idColumn: 'id',
  projectOf: (alias) => `${alias}.project_id`,
  ownedBy: (alias, user) => `COALESCE(${alias}.actor_id = ${user}, false)`,
  ownedByAttributes: ({ actorId }, principal) => actorId === principal.user.id,
};
