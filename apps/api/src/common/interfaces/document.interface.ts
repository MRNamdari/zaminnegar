import type { DocumentStatus } from '../enums/document-status.enum';

/** A file an owner uploaded for one of their shares (a parcel they own, entirely or partly). */
export interface IDocument {
  id: string;
  /** Always the project of the parcel (enforced by the database). */
  projectId: string;
  /** (parcelId, ownerId) is the share the document belongs to. */
  parcelId: string;
  ownerId: string;
  title: string;
  description: string | null;
  status: DocumentStatus;
  /** The name the file had when it was uploaded. */
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  /** Set when, and only when, the status is `rejected`. */
  rejectionReason: string | null;
  /** The project member who made the last decision; null while pending. */
  reviewedById: string | null;
  reviewedAt: Date | null;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
}
