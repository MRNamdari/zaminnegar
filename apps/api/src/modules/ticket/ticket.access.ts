import { Resource } from '../auth/permissions';
import type { ResourceAccessDefinition } from '../auth/access/resource-access';

/**
 * Support tickets.
 *
 *   tickets.project_id  the project (always the project of the parcel)
 *   tickets.owner_id    the owner record (`owners.id`) the ticket is for; a ticket is `own` for the user of that owner
 *                       record. Staff reach tickets as `others`
 *   tickets.status      available to rules; whether a closed ticket takes a message is answered by the commands (409),
 *                       not by a rule, which would hide the ticket from its owner as "not found"
 *
 * `ticket:create` is held on `own` only, by the `owner` role: a ticket is opened by the owner it is for, and the
 * command checks the owner record from the request.
 */
export const ticketAccess: ResourceAccessDefinition = {
  resource: Resource.ticket,
  table: 'tickets',
  idColumn: 'id',
  projectOf: (alias) => `${alias}.project_id`,
  ownedBy: (alias, user) =>
    `EXISTS (SELECT 1 FROM owners ticket_owner WHERE ticket_owner.id = ${alias}.owner_id AND ticket_owner.user_id = ${user})`,
  attributes: { status: 'status' },
  relationFromRequest: true,
};
