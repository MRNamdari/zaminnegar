export class GetDocumentFileQuery {
  constructor(public readonly id: string) {}
}

export interface DocumentFile {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
}
