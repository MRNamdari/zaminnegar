import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { DocumentIntegrityError, DocumentNotFoundError } from '../errors';
import { DocumentRepository } from '../repositories/document.repository';
import { DocumentStorageService } from '../services/document-storage.service';
import { sha256Hex } from '../utils/document-file';
import { DocumentFile, GetDocumentFileQuery } from './get-document-file.query';

/** Fetches the file from the file server (which decrypts it) and checks it against the hash recorded at upload. */
@QueryHandler(GetDocumentFileQuery)
export class GetDocumentFileHandler implements IQueryHandler<GetDocumentFileQuery, DocumentFile> {
  constructor(
    private readonly documents: DocumentRepository,
    private readonly storage: DocumentStorageService,
  ) {}

  async execute({ id }: GetDocumentFileQuery): Promise<DocumentFile> {
    const document = await this.documents.findById(id);
    if (!document) throw new DocumentNotFoundError(id);

    const buffer = await this.storage.read(document.fileRemotePath);
    if (sha256Hex(buffer) !== document.contentSha256) throw new DocumentIntegrityError(id);
    return { buffer, fileName: document.fileName, mimeType: document.mimeType };
  }
}
