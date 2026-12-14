import { ApproveDocumentHandler, RejectDocumentHandler, ReviewDocumentHandler } from './document-decision.handlers';
import { CreateDocumentHandler } from './create-document.handler';
import { DeleteDocumentHandler } from './delete-document.handler';
import { UpdateDocumentHandler } from './update-document.handler';

export const DocumentCommandHandlers = [
  CreateDocumentHandler,
  UpdateDocumentHandler,
  DeleteDocumentHandler,
  ReviewDocumentHandler,
  ApproveDocumentHandler,
  RejectDocumentHandler,
];
