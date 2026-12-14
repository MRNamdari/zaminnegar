import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Document } from '../entities/document.entity';
import { DocumentNotFoundError } from '../errors';
import { DocumentRepository } from '../repositories/document.repository';
import { GetDocumentQuery } from './get-document.query';

@QueryHandler(GetDocumentQuery)
export class GetDocumentHandler implements IQueryHandler<GetDocumentQuery, Document> {
  constructor(private readonly documents: DocumentRepository) {}

  async execute({ id }: GetDocumentQuery): Promise<Document> {
    const document = await this.documents.findById(id);
    if (!document) throw new DocumentNotFoundError(id);
    return document;
  }
}
