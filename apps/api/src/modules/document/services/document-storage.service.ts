import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { FileServerService } from '../../file-server';

/**
 * The only place that talks to the file server. Documents are stored with `uploadAndHash`, i.e. encrypted by the file
 * server, and read back with `downloadHash` (decrypted by it).
 */
@Injectable()
export class DocumentStorageService {
  private readonly logger = new Logger(DocumentStorageService.name);

  constructor(private readonly files: FileServerService) {}

  /** Stores the bytes and returns where the file server keeps them. */
  async store(file: { data: Buffer; extension: string; mimeType: string }): Promise<string> {
    // The original name never reaches the file server (it only accepts letters, digits and hyphens in paths).
    const { fromRemotePath } = await this.files.fsUploadAndHash({
      file: { data: file.data, filename: `${randomUUID()}.${file.extension}`, mimeType: file.mimeType },
    });
    return fromRemotePath;
  }

  async read(remotePath: string): Promise<Buffer> {
    const { base64 } = await this.files.fsDownloadHash({ fromRemotePath: remotePath });
    return Buffer.from(base64, 'base64');
  }

  /** Best effort clean-up of a file whose document could not be saved; never throws. */
  async discard(remotePath: string): Promise<void> {
    try {
      await this.files.fsDeleteHash({ fromRemotePath: remotePath });
    } catch (error) {
      this.logger.warn(`Could not remove the orphaned file ${remotePath}: ${error instanceof Error ? error.message : error}`);
    }
  }
}
