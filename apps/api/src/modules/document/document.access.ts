import { DOCUMENT_APPROVED_STATUS } from '../auth/abilities/app-ability';
import { Action, Resource } from '../auth/permissions';
import type { ResourceAccessDefinition } from '../auth/access/resource-access';

/**
 * Ownership documents (deeds, IDs, ...).
 *
 *   documents.project_id  the project (always the project of the parcel)
 *   documents.owner_id    the owner record (`owners.id`) the document belongs to; a document is `own` for the user
 *                         of that owner record
 *   documents.status      `approved` documents are read-only for their owner; in any other status the owner may
 *                         also create, edit and delete them
 *
 * Project members decide on documents with `approve`, `reject` and `review`. Project roles hold those only on the
 * `others` target (see the Documents migration), so nobody decides on a document that is their own.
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
