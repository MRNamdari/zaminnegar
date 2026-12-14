import { createHash } from 'node:crypto';
import { UnsupportedDocumentTypeError } from '../errors';

export interface DocumentFileType {
  mime: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/tiff';
  /** Extensions (lower case, no dot) that may carry this type. */
  extensions: readonly string[];
}

const PDF: DocumentFileType = { mime: 'application/pdf', extensions: ['pdf'] };
const JPEG: DocumentFileType = { mime: 'image/jpeg', extensions: ['jpg', 'jpeg'] };
const PNG: DocumentFileType = { mime: 'image/png', extensions: ['png'] };
const TIFF: DocumentFileType = { mime: 'image/tiff', extensions: ['tif', 'tiff'] };

const startsWith = (buffer: Buffer, bytes: readonly number[]): boolean =>
  buffer.length >= bytes.length && bytes.every((byte, index) => buffer[index] === byte);

/** What the bytes say the file is (never what the client claims). */
export function sniffDocumentType(buffer: Buffer): DocumentFileType | null {
  if (buffer.subarray(0, 1024).includes('%PDF-')) return PDF;
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return JPEG;
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return PNG;
  if (startsWith(buffer, [0x49, 0x49, 0x2a, 0x00]) || startsWith(buffer, [0x4d, 0x4d, 0x00, 0x2a])) return TIFF;
  return null;
}

export const extensionOf = (fileName: string): string => {
  const dot = fileName.lastIndexOf('.');
  return dot < 0 ? '' : fileName.slice(dot + 1).toLowerCase();
};

/** The content must be PDF / JPEG / PNG / TIFF and the extension must agree with it. */
export function inspectDocumentFile(buffer: Buffer, fileName: string): DocumentFileType & { extension: string } {
  const type = sniffDocumentType(buffer);
  const extension = extensionOf(fileName);
  if (!type || !type.extensions.includes(extension)) throw new UnsupportedDocumentTypeError();
  return { ...type, extension };
}

export const sha256Hex = (buffer: Buffer): string => createHash('sha256').update(buffer).digest('hex');

/** `Content-Disposition` for a download, with an ASCII fallback and the real (UTF-8) name. */
export function attachmentDisposition(fileName: string): string {
  const fallback = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}
