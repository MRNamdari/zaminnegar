import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { DocumentStatus } from '@/common/enums/document-status.enum';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import type { Principal } from '../../auth/auth.types';
import { Action, Resource } from '../../auth/permissions';
import { OwnerRepository } from '../../owner/repositories/owner.repository';
import { canTransition } from '../document-status.rules';
import { Document } from '../entities/document.entity';
import { DocumentNotFoundError, InvalidDocumentTransitionError } from '../errors';
import { DocumentRepository } from '../repositories/document.repository';

export type DocumentDecision = Action.review | Action.approve | Action.reject;

const TARGET_STATUS: Record<DocumentDecision, DocumentStatus> = {
  [Action.review]: DocumentStatus.review,
  [Action.approve]: DocumentStatus.approved,
  [Action.reject]: DocumentStatus.rejected,
};

/** What happens to a document once it exists: who may do what to it, and its review. */
@Injectable()
export class DocumentWorkflowService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly documents: DocumentRepository,
    private readonly owners: OwnerRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  /**
   * Re-checks, on the locked row, what the guard checked on the row it read: the status (and so the owner's rights)
   * may have changed in between. Whether the document is the caller's own is decided by the owner it belongs to.
   */
  async assertCan(actor: Principal, action: Action, document: Document, manager: EntityManager): Promise<void> {
    const owner = await this.owners.findById(document.ownerId, manager);
    this.policy.assertCan(actor, action, Resource.document, {
      ...projectAttributes(Resource.document, document.projectId, owner?.userId === actor.user.id),
      status: document.status,
    });
  }

  /** A project member's decision: review, approve or reject (`reason` is required for a rejection). */
  decide(actor: Principal, id: string, decision: DocumentDecision, reason?: string): Promise<Document> {
    return this.dataSource.transaction(async (manager) => {
      const document = await this.documents.findByIdForUpdate(id, manager);
      if (!document) throw new DocumentNotFoundError(id);
      await this.assertCan(actor, decision, document, manager);

      const to = TARGET_STATUS[decision];
      if (!canTransition(document.status, to)) throw new InvalidDocumentTransitionError(document.status, to);

      document.status = to;
      document.reviewedById = actor.user.id;
      document.reviewedAt = new Date();
      document.rejectionReason = to === DocumentStatus.rejected ? (reason ?? null) : null;
      return this.documents.save(document, manager);
    });
  }
}
