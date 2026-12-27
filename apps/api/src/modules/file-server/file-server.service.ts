import { HttpService } from '@nestjs/axios';
import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import FormData from 'form-data';
import { FILE_SERVER_OPTIONS } from './file-server.constants';
import { FileServerException } from './file-server.exception';
import {
  FileInput,
  FileServerEnvelope,
  FileServerModuleOptions,
  FileServerTarget,
  FsBase64Result,
  FsHashResult,
  FsPathParams,
  FsUploadAndHashParams,
  FsUploadedFile,
  FsUploadParams,
  FtpDownloadParams,
  FtpFileRemotePathParams,
  FtpListParams,
  FtpPwdParams,
  FtpUploadParams,
  FtpUploadResult,
  ThumbnailBase64Response,
} from './file-server.interfaces';

/**
 * Derived from HttpService so it always matches the axios version that
 * @nestjs/axios actually uses (avoids duplicate-axios type clashes, e.g. with pnpm).
 */
export type FileServerRequestConfig = Parameters<
  HttpService['axiosRef']['request']
>[0];

/** `sreviceType` is fixed by the API: `ftp` on /fileServer/*, `fs` on /fileSystem/*. */
type ServiceKind = 'ftp' | 'fs';

const MAX_FILES_PER_UPLOAD = 10;

@Injectable()
export class FileServerService {
  constructor(
    private readonly http: HttpService,
    @Inject(FILE_SERVER_OPTIONS)
    private readonly options: FileServerModuleOptions,
  ) {}

  /* =====================================================================
   *  FTP  (/fileServer/*)
   * ===================================================================== */

  /** POST /fileServer/upload (1-10 files) -> `{ RemotePath }` */
  async ftpUpload(
    p: FtpUploadParams,
    cfg?: FileServerRequestConfig,
  ): Promise<FtpUploadResult> {
    return this.enveloped<FtpUploadResult>(
      this.multipart('/fileServer/upload', 'ftp', p, p.files, {}, cfg),
    );
  }

  /** POST /fileServer/download: the file is saved to `toPath` on the server. */
  async ftpDownload<T = unknown>(
    p: FtpDownloadParams,
    cfg?: FileServerRequestConfig,
  ): Promise<T> {
    return this.enveloped<T>(
      this.post(
        '/fileServer/download',
        {
          fromRemotePath: p.fromRemotePath,
          toPath: p.toPath,
          fileNameSave: p.fileNameSave,
          ...this.target('ftp', p),
        },
        cfg,
      ),
    );
  }

  /** POST /fileServer/list */
  async ftpList<T = unknown>(
    p: FtpListParams,
    cfg?: FileServerRequestConfig,
  ): Promise<T> {
    return this.enveloped<T>(
      this.post(
        '/fileServer/list',
        { path: p.path, ...this.target('ftp', p) },
        cfg,
      ),
    );
  }

  /** DELETE /fileServer/delete */
  async ftpDelete<T = unknown>(
    p: FtpFileRemotePathParams,
    cfg?: FileServerRequestConfig,
  ): Promise<T> {
    return this.enveloped<T>({
      method: 'DELETE',
      url: '/fileServer/delete',
      data: { fileRemotePath: p.fileRemotePath, ...this.target('ftp', p) },
      ...cfg,
    });
  }

  /** POST /fileServer/sizeOneFile */
  async ftpFileSize<T = unknown>(
    p: FtpFileRemotePathParams,
    cfg?: FileServerRequestConfig,
  ): Promise<T> {
    return this.enveloped<T>(
      this.post(
        '/fileServer/sizeOneFile',
        { fileRemotePath: p.fileRemotePath, ...this.target('ftp', p) },
        cfg,
      ),
    );
  }

  /** POST /fileServer/pwd */
  async ftpPwd<T = unknown>(
    p: FtpPwdParams = {},
    cfg?: FileServerRequestConfig,
  ): Promise<T> {
    return this.enveloped<T>(
      this.post('/fileServer/pwd', this.target('ftp', p), cfg),
    );
  }

  /* =====================================================================
   *  File System  (/fileSystem/*)
   * ===================================================================== */

  /** POST /fileSystem/upload (1-10 files): stored as base64, no encryption. */
  async fsUploadBase64(
    p: FsUploadParams,
    cfg?: FileServerRequestConfig,
  ): Promise<FsUploadedFile[]> {
    return this.enveloped<FsUploadedFile[]>(
      this.multipart('/fileSystem/upload', 'fs', p, p.files, this.thumb(p), cfg),
    );
  }

  /** POST /fileSystem/upload-raw (1-10 files): stored as is, no encryption. */
  async fsUploadRaw(
    p: FsUploadParams,
    cfg?: FileServerRequestConfig,
  ): Promise<FsUploadedFile[]> {
    return this.enveloped<FsUploadedFile[]>(
      this.multipart(
        '/fileSystem/upload-raw',
        'fs',
        p,
        p.files,
        this.thumb(p),
        cfg,
      ),
    );
  }

  /** POST /fileSystem/uploadAndHash (exactly 1 file): stored as an encrypted text string. */
  async fsUploadAndHash(
    p: FsUploadAndHashParams,
    cfg?: FileServerRequestConfig,
  ): Promise<FsHashResult> {
    return this.enveloped<FsHashResult>(
      this.multipart('/fileSystem/uploadAndHash', 'fs', p, p.file, {}, cfg),
    );
  }

  /** POST /fileSystem/downloadBase64 */
  async fsDownloadBase64(
    p: FsPathParams,
    cfg?: FileServerRequestConfig,
  ): Promise<FsBase64Result> {
    return this.enveloped<FsBase64Result>(
      this.byPath('/fileSystem/downloadBase64', p, cfg),
    );
  }

  /** POST /fileSystem/downloadHash: the file is decrypted by the server and returned as base64. */
  async fsDownloadHash(
    p: FsPathParams,
    cfg?: FileServerRequestConfig,
  ): Promise<FsBase64Result> {
    const result = await this.enveloped<unknown>(
      this.byPath('/fileSystem/downloadHash', p, cfg),
    );
    const base64 = this.hashDownloadBase64(result);
    if (base64 === undefined) {
      throw new FileServerException(
        'Unexpected response from the file server',
        HttpStatus.BAD_GATEWAY,
        result,
      );
    }
    return { base64 };
  }

  /** POST /fileSystem/deleteBase64 */
  async fsDeleteBase64(
    p: FsPathParams,
    cfg?: FileServerRequestConfig,
  ): Promise<boolean> {
    return this.enveloped<boolean>(
      this.byPath('/fileSystem/deleteBase64', p, cfg),
    );
  }

  /** POST /fileSystem/delete */
  async fsDelete(
    p: FsPathParams,
    cfg?: FileServerRequestConfig,
  ): Promise<boolean> {
    return this.enveloped<boolean>(this.byPath('/fileSystem/delete', p, cfg));
  }

  /** POST /fileSystem/deleteHash */
  async fsDeleteHash(
    p: FsPathParams,
    cfg?: FileServerRequestConfig,
  ): Promise<boolean> {
    return this.enveloped<boolean>(
      this.byPath('/fileSystem/deleteHash', p, cfg),
    );
  }

  /**
   * POST /fileSystem/delete-raw. The spec declares the response as `object` with the example `true` and no
   * envelope, so the body is returned as is.
   */
  async fsDeleteRaw<T = boolean>(
    p: FsPathParams,
    cfg?: FileServerRequestConfig,
  ): Promise<T> {
    return this.request<T>(this.byPath('/fileSystem/delete-raw', p, cfg));
  }

  /** POST /fileSystem/thumbnail-base64 (response is not wrapped in the envelope). */
  async fsGetThumbnailBase64(
    p: FsPathParams,
    cfg?: FileServerRequestConfig,
  ): Promise<ThumbnailBase64Response> {
    return this.request<ThumbnailBase64Response>(
      this.byPath('/fileSystem/thumbnail-base64', p, cfg),
    );
  }

  /** POST /fileSystem/delete-thumbnail-base64 (same response caveat as `fsDeleteRaw`). */
  async fsDeleteThumbnailBase64<T = boolean>(
    p: FsPathParams,
    cfg?: FileServerRequestConfig,
  ): Promise<T> {
    return this.request<T>(
      this.byPath('/fileSystem/delete-thumbnail-base64', p, cfg),
    );
  }

  /* =====================================================================
   *  Internals
   * ===================================================================== */

  private target(kind: ServiceKind, p: FileServerTarget) {
    const systemName = p.systemName ?? this.options.defaultSystemName;
    if (!systemName || systemName.length < 2 || systemName.length > 30) {
      throw new FileServerException(
        'systemName is required and must be 2-30 characters (pass it per call or set defaultSystemName in the module options)',
        HttpStatus.BAD_REQUEST,
      );
    }
    return { systemName, sreviceType: kind };
  }

  private hashDownloadBase64(result: unknown): string | undefined {
    if (typeof result !== 'object' || result === null) return undefined;

    if ('base64' in result && typeof result.base64 === 'string') {
      return result.base64;
    }

    if (
      !('message_developer' in result) ||
      !('success' in result) ||
      result.success !== true ||
      typeof result.message_developer !== 'object' ||
      result.message_developer === null ||
      !('additional_info' in result.message_developer)
    ) {
      return undefined;
    }
    const additionalInfo = result.message_developer.additional_info;
    return Array.isArray(additionalInfo) && typeof additionalInfo[0] === 'string'
      ? additionalInfo[0]
      : undefined;
  }

  private thumb(p: { createThumbnail?: boolean }): Record<string, string> {
    return p.createThumbnail === undefined
      ? {}
      : { createThumbnail: String(p.createThumbnail) };
  }

  private post(
    url: string,
    data: unknown,
    cfg?: FileServerRequestConfig,
  ): FileServerRequestConfig {
    return { method: 'POST', url, data, ...cfg };
  }

  private byPath(
    url: string,
    p: FsPathParams,
    cfg?: FileServerRequestConfig,
  ): FileServerRequestConfig {
    return this.post(
      url,
      { fromRemotePath: p.fromRemotePath, ...this.target('fs', p) },
      cfg,
    );
  }

  private multipart(
    url: string,
    kind: ServiceKind,
    target: FileServerTarget,
    files: FileInput | readonly FileInput[],
    extra: Record<string, string>,
    cfg?: FileServerRequestConfig,
  ): FileServerRequestConfig {
    const list = Array.isArray(files) ? files : [files as FileInput];
    if (list.length < 1 || list.length > MAX_FILES_PER_UPLOAD) {
      throw new FileServerException(
        `Between 1 and ${MAX_FILES_PER_UPLOAD} files can be uploaded at once`,
        HttpStatus.BAD_REQUEST,
      );
    }
    const { systemName, sreviceType } = this.target(kind, target);
    const form = new FormData();
    for (const file of list) {
      form.append('files', file.data, {
        filename: file.filename,
        contentType: file.mimeType,
      });
    }
    form.append('systemName', systemName);
    form.append('sreviceType', sreviceType);
    for (const [k, v] of Object.entries(extra)) form.append(k, v);

    return {
      method: 'POST',
      url,
      data: form,
      ...cfg,
      headers: { ...form.getHeaders(), ...(cfg?.headers as object) },
    };
  }

  /** Calls the API and unwraps `{ success, result, message }`; `success: false` becomes an exception. */
  private async enveloped<T>(config: FileServerRequestConfig): Promise<T> {
    const body = await this.request<FileServerEnvelope<T>>(config);
    if (!body || typeof body !== 'object' || !('result' in body)) {
      throw new FileServerException(
        'Unexpected response from the file server',
        HttpStatus.BAD_GATEWAY,
        body,
      );
    }
    if (body.success === false) {
      throw new FileServerException(
        body.message || 'The file server reported a failure',
        HttpStatus.BAD_GATEWAY,
        body,
      );
    }
    return body.result;
  }

  /**
   * All connection settings (baseURL, timeout, auth) are applied per request,
   * so this works with any HttpService instance and never mutates it.
   */
  private async request<T>(config: FileServerRequestConfig): Promise<T> {
    try {
      const token =
        typeof this.options.token === 'function'
          ? await this.options.token()
          : this.options.token;

      const res = await this.http.axiosRef.request<T>({
        baseURL: this.options.baseUrl,
        timeout: this.options.timeout ?? 30_000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
        ...config,
        headers: {
          ...this.options.headers,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(config.headers as Record<string, string> | undefined),
        },
      });
      return res.data;
    } catch (e) {
      throw FileServerException.from(e);
    }
  }
}
