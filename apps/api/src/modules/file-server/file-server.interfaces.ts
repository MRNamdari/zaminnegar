import { ModuleMetadata } from '@nestjs/common';
import { Readable } from 'stream';

export interface FileServerModuleOptions {
  /** Base URL of the file server, e.g. https://files.example.com */
  baseUrl: string;
  /** JWT (Bearer) token, or a function returning it (may be async) */
  token?: string | (() => string | Promise<string>);
  /** Timeout in milliseconds (default: 30000) */
  timeout?: number;
  /** Default `systemName` for every request (2-30 characters, per the API) */
  defaultSystemName?: string;
  /** Extra headers sent with every request */
  headers?: Record<string, string>;
  /** Register the module globally */
  isGlobal?: boolean;
}

export interface FileServerModuleAsyncOptions
  extends Pick<ModuleMetadata, 'imports'> {
  useFactory: (
    ...args: any[]
  ) => Promise<FileServerModuleOptions> | FileServerModuleOptions;
  inject?: any[];
  isGlobal?: boolean;
}

/**
 * `sreviceType` (the API's own spelling) is not part of the SDK's input: it is fixed by the API per endpoint
 * (`ftp` for /fileServer/*, `fs` for /fileSystem/*) and set by the SDK.
 */
export interface FileServerTarget {
  systemName?: string;
}

export interface FileInput {
  data: Buffer | Readable;
  filename: string;
  mimeType?: string;
}

/** Response envelope used by the file server. The SDK unwraps it and returns `result`. */
export interface FileServerEnvelope<T> {
  success: boolean;
  result: T;
  message: string;
}

/* ---------------- FTP (/fileServer/*) ---------------- */

export interface FtpUploadParams extends FileServerTarget {
  /** 1 to 10 files */
  files: FileInput | readonly FileInput[];
}

/** `result` of FtpUploadResultDto. Note the API's capital R. */
export interface FtpUploadResult {
  RemotePath: string;
  [key: string]: unknown;
}

export interface FtpDownloadParams extends FileServerTarget {
  fromRemotePath: string;
  toPath: string;
  fileNameSave: string;
}

export interface FtpListParams extends FileServerTarget {
  path: string;
}

export interface FtpFileRemotePathParams extends FileServerTarget {
  fileRemotePath: string;
}

export type FtpPwdParams = FileServerTarget;

/* ---------------- File System (/fileSystem/*) ---------------- */

export interface FsUploadParams extends FileServerTarget {
  /** 1 to 10 files */
  files: FileInput | readonly FileInput[];
  createThumbnail?: boolean;
}

/** uploadAndHash takes exactly one file. */
export interface FsUploadAndHashParams extends FileServerTarget {
  file: FileInput;
}

export interface FsPathParams extends FileServerTarget {
  fromRemotePath: string;
}

export interface FsUploadedFile {
  fromRemotePath: string;
  thumbnailPath?: string;
  /** Only returned by the base64 upload. */
  base64?: string;
}

export interface FsBase64Result {
  base64: string;
}

export interface FsHashResult {
  fromRemotePath: string;
}

/** Returned as is (the API does not wrap it in the envelope). */
export interface ThumbnailBase64Response {
  /** e.g. data:image/jpeg;base64,/9j/4AAQ... */
  base64: string;
}
