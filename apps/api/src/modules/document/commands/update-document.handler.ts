import { BadRequestException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { Action } from '../../auth/permissions';
import { Document } from '../entities/document.entity';
import { DocumentNotFoundError } from '../errors';
import { DocumentRepository } from '../repositories/document.repository';
import { DocumentWorkflowService } from '../services/document-workflow.service';
import { UpdateDocumentCommand } from './update-document.command';

@CommandHandler(UpdateDocumentCommand)
export class UpdateDocumentHandler implements ICommandHandler<UpdateDocumentCommand, Document> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly documents: DocumentRepository,
    private readonly workflow: DocumentWorkflowService,
  ) {}

  execute({ actor, id, dto }: UpdateDocumentCommand): Promise<Document> {
    if (dto.title === undefined && dto.description === undefined) {
      throw new BadRequestException({ code: 'NOTHING_TO_UPDATE', message: 'Send a title and/or a description' });
    }
    return this.dataSource.transaction(async (manager) => {
      const document = await this.documents.findByIdForUpdate(id, manager);
      if (!document) throw new DocumentNotFoundError(id);
      await this.workflow.assertCan(actor, Action.update, document, manager);

      if (dto.title !== undefined) document.title = dto.title;
      if (dto.description !== undefined) document.description = dto.description === '' ? null : dto.description;
      return this.documents.save(document, manager);
    });
  }
}
