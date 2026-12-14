import type { ConfigService } from '@nestjs/config';

export const DOCUMENT_CONFIG = Symbol('DOCUMENT_CONFIG');

export interface DocumentConfig {
  /** Largest accepted file, in bytes. */
  maxFileBytes: number;
}

const DEFAULT_MAX_FILE_SIZE_MB = 10;

/** `DOCUMENT_MAX_FILE_SIZE_MB` (default 10). */
export function loadDocumentConfig(config: ConfigService): DocumentConfig {
  const megabytes = Number(config.get('DOCUMENT_MAX_FILE_SIZE_MB') ?? DEFAULT_MAX_FILE_SIZE_MB);
  if (!Number.isFinite(megabytes) || megabytes <= 0) {
    throw new Error('DOCUMENT_MAX_FILE_SIZE_MB must be a positive number');
  }
  return { maxFileBytes: Math.floor(megabytes * 1024 * 1024) };
}
