import type { Principal } from '../../auth/auth.types';

export interface CreateDocumentInput {
  title: string;
  description?: string;
  /** Omitted: the caller's own owner record in the parcel's project. */
  ownerId?: string;
  file: {
    buffer: Buffer;
    /** The name the file was uploaded with. */
    fileName: string;
    /** Detected from the content, not claimed by the client. */
    mimeType: string;
    extension: string;
  };
}

export class CreateDocumentCommand {
  constructor(
    public readonly actor: Principal,
    public readonly parcelId: string,
    public readonly input: CreateDocumentInput,
  ) {}
}
