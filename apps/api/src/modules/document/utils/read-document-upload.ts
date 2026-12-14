import type { FastifyRequest } from 'fastify';
import type { MultipartValue } from '@fastify/multipart';
import { DocumentFileRequiredError, DocumentTooLargeError } from '../errors';

export interface DocumentUpload {
  /** The text fields of the form, whatever order they came in. */
  fields: Record<string, string>;
  file: { buffer: Buffer; fileName: string };
}

const isLimitError = (error: unknown, code: string): boolean =>
  typeof error === 'object' && error !== null && (error as { code?: string }).code === code;

/**
 * Reads a multipart form with exactly one file part named `file` (kept in memory, at most `maxBytes`) and any number
 * of text fields. Fields are collected in any order (they need not precede the file).
 */
export async function readDocumentUpload(req: FastifyRequest, maxBytes: number): Promise<DocumentUpload> {
  if (!req.isMultipart()) throw new DocumentFileRequiredError();

  const fields: Record<string, string> = {};
  let file: DocumentUpload['file'] | undefined;

  try {
    for await (const part of req.parts({ limits: { fileSize: maxBytes, files: 1, fields: 10, parts: 12 } })) {
      if (part.type === 'file') {
        if (part.fieldname !== 'file' || file) {
          part.file.resume();
          throw new DocumentFileRequiredError();
        }
        const buffer = await part.toBuffer();
        if (part.file.truncated) throw new DocumentTooLargeError(maxBytes);
        file = { buffer, fileName: part.filename };
      } else {
        const value = (part as MultipartValue).value;
        if (typeof value === 'string') fields[part.fieldname] = value;
      }
    }
  } catch (error) {
    if (isLimitError(error, 'FST_REQ_FILE_TOO_LARGE')) throw new DocumentTooLargeError(maxBytes);
    if (isLimitError(error, 'FST_FILES_LIMIT') || isLimitError(error, 'FST_PARTS_LIMIT') || isLimitError(error, 'FST_FIELDS_LIMIT')) {
      throw new DocumentFileRequiredError();
    }
    throw error;
  }

  if (!file || file.buffer.length === 0) throw new DocumentFileRequiredError();
  return { fields, file };
}
