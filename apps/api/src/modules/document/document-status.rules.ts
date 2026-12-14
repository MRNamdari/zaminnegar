import { DocumentStatus } from '@/common/enums/document-status.enum';

/** pending -> review -> approved | rejected, or straight from pending to a decision. Decisions are final. */
const TRANSITIONS: Record<DocumentStatus, readonly DocumentStatus[]> = {
  [DocumentStatus.pending]: [DocumentStatus.review, DocumentStatus.approved, DocumentStatus.rejected],
  [DocumentStatus.review]: [DocumentStatus.approved, DocumentStatus.rejected],
  [DocumentStatus.rejected]: [],
  [DocumentStatus.approved]: [],
};

export const canTransition = (from: DocumentStatus, to: DocumentStatus): boolean => TRANSITIONS[from].includes(to);
