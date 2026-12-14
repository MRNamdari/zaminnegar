import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { Action } from '../../auth/permissions';
import { DocumentNotFoundError } from '../errors';
import { DocumentRepository } from '../repositories/document.repository';
import { DocumentWorkflowService } from '../services/document-workflow.service';
import { DeleteDocumentCommand } from './delete-document.command';

@CommandHandler(DeleteDocumentCommand)
export class DeleteDocumentHandler implements ICommandHandler<DeleteDocumentCommand, void> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly documents: DocumentRepository,
    private readonly workflow: DocumentWorkflowService,
  ) {}

  execute({ actor, id }: DeleteDocumentCommand): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      const document = await this.documents.findByIdForUpdate(id, manager);
      if (!document) throw new DocumentNotFoundError(id);
      await this.workflow.assertCan(actor, Action.delete, document, manager);
      await this.documents.deleteById(id, manager);
    });
  }
}
