import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { PaginatedResult } from '@/common/utils/paginate';
import { Document } from '../entities/document.entity';
import { DocumentRepository } from '../repositories/document.repository';
import { ListDocumentsQuery } from './list-documents.query';

@QueryHandler(ListDocumentsQuery)
export class ListDocumentsHandler implements IQueryHandler<ListDocumentsQuery, PaginatedResult<Document>> {
  constructor(private readonly documents: DocumentRepository) {}

  execute({ query, scope }: ListDocumentsQuery): Promise<PaginatedResult<Document>> {
    return this.documents.findPage(query, scope);
  }
}
