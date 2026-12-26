import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import type { Principal } from '../../auth/auth.types';
import { Action, Resource } from '../../auth/permissions';
import { UUID_PATTERN } from '../../auth/utils/uuid';
import type { Document } from '../../document/entities/document.entity';
import { DocumentRepository } from '../../document/repositories/document.repository';
import type { Ticket } from '../entities/ticket.entity';
import { TicketDocumentNotAttachableError } from '../errors';

/**
 * Decides which documents a message may carry. Documents are uploaded first, through the document module (its
 * storage, review and soft deletion are untouched), and only referenced here. A document may be attached when:
 *
 *   - it exists and was not deleted;
 *   - it belongs to the ticket's project, parcel and owner: whatever the client says, only what the ticket is about;
 *   - the sender uploaded it (`created_by`, filled by the database from the acting user, never by the client);
 *   - the sender may read it under the document rules: access to a document is decided by them, not by the ticket.
 *
 * The database checks the first three again when the link is written (`ticket_message_documents_guard`).
 */
@Injectable()
export class TicketAttachmentService {
  constructor(
    private readonly documents: DocumentRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  /** The documents to attach, each once, or an error naming the ones that cannot be. */
  async resolve(
    actor: Principal,
    ticket: Pick<Ticket, 'projectId' | 'parcelId' | 'ownerId'>,
    isOwn: boolean,
    documentIds: readonly string[],
    manager: EntityManager,
  ): Promise<Document[]> {
    const ids = [...new Set(documentIds)];
    if (ids.length === 0) return [];

    const wellFormed = ids.filter((id) => UUID_PATTERN.test(id));
    const found = new Map((wellFormed.length > 0 ? await this.documents.findByIds(wellFormed, manager) : []).map((d) => [d.id, d]));

    const refused = ids.filter((id) => {
      const document = found.get(id);
      return !document || !this.attachable(actor, ticket, isOwn, document);
    });
    if (refused.length > 0) throw new TicketDocumentNotAttachableError(refused);
    return ids.map((id) => found.get(id) as Document);
  }

  private attachable(actor: Principal, ticket: Pick<Ticket, 'projectId' | 'parcelId' | 'ownerId'>, isOwn: boolean, document: Document): boolean {
    return (
      document.projectId === ticket.projectId &&
      document.parcelId === ticket.parcelId &&
      document.ownerId === ticket.ownerId &&
      document.createdById === actor.user.id &&
      this.policy.can(actor, Action.read, Resource.document, {
        ...projectAttributes(Resource.document, document.projectId, isOwn),
        status: document.status,
      })
    );
  }
}
