import { GetDocumentFileHandler } from './get-document-file.handler';
import { GetDocumentHandler } from './get-document.handler';
import { ListDocumentsHandler } from './list-documents.handler';

export const DocumentQueryHandlers = [GetDocumentHandler, ListDocumentsHandler, GetDocumentFileHandler];
