import { DOCUMENT_APPROVED_STATUS } from '../../abilities/app-ability';
import { Action, Resource } from '../../permissions';
import type { ResourceAccessDefinition } from '../resource-access';

/**
 * Ownership documents (deeds, IDs, ...). The `document` entity does not exist yet; this is the contract it has to
 * meet, and it moves to the document module when that is written:
 *
 *   documents.project_id  the project
 *   documents.owner_id    the owner record (`owners.id`) the document belongs to; a document is `own` for the user
 *                         of that owner record
 *   documents.status      `approved` documents are read-only for their owner; any other status may also be
 *                         created, edited and deleted by the owner
 */
export const documentAccess: ResourceAccessDefinition = {
  resource: Resource.document,
  table: 'documents',
  idColumn: 'id',
  projectOf: (alias) => `${alias}.project_id`,
  ownedBy: (alias, user) =>
    `EXISTS (SELECT 1 FROM owners doc_owner WHERE doc_owner.id = ${alias}.owner_id AND doc_owner.user_id = ${user})`,
  attributes: { status: 'status' },
  ownConditions: {
    [Action.create]: { status: { $ne: DOCUMENT_APPROVED_STATUS } },
    [Action.update]: { status: { $ne: DOCUMENT_APPROVED_STATUS } },
    [Action.delete]: { status: { $ne: DOCUMENT_APPROVED_STATUS } },
  },
  relationFromRequest: true,
};
