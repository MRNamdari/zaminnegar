import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Action } from '../../auth/permissions';
import { Document } from '../entities/document.entity';
import { DocumentWorkflowService } from '../services/document-workflow.service';
import { ApproveDocumentCommand } from './approve-document.command';
import { RejectDocumentCommand } from './reject-document.command';
import { ReviewDocumentCommand } from './review-document.command';

@CommandHandler(ReviewDocumentCommand)
export class ReviewDocumentHandler implements ICommandHandler<ReviewDocumentCommand, Document> {
  constructor(private readonly workflow: DocumentWorkflowService) {}

  execute({ actor, id }: ReviewDocumentCommand): Promise<Document> {
    return this.workflow.decide(actor, id, Action.review);
  }
}

@CommandHandler(ApproveDocumentCommand)
export class ApproveDocumentHandler implements ICommandHandler<ApproveDocumentCommand, Document> {
  constructor(private readonly workflow: DocumentWorkflowService) {}

  execute({ actor, id }: ApproveDocumentCommand): Promise<Document> {
    return this.workflow.decide(actor, id, Action.approve);
  }
}

@CommandHandler(RejectDocumentCommand)
export class RejectDocumentHandler implements ICommandHandler<RejectDocumentCommand, Document> {
  constructor(private readonly workflow: DocumentWorkflowService) {}

  execute({ actor, id, reason }: RejectDocumentCommand): Promise<Document> {
    return this.workflow.decide(actor, id, Action.reject, reason);
  }
}
