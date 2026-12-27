import assert from 'node:assert/strict';
import { HttpService } from '@nestjs/axios';
import { describe, it } from 'node:test';
import { FileServerException } from './file-server.exception';
import { FileServerService } from './file-server.service';

function serviceReturning(result: unknown): FileServerService {
  const http = new HttpService();
  http.axiosRef.defaults.adapter = async (config) => ({
    data: { success: true, result, message: 'success' },
    status: 201,
    statusText: 'Created',
    headers: {},
    config,
  });
  return new FileServerService(http, {
    baseUrl: 'https://files.example.test',
    defaultSystemName: 'test',
  });
}

describe('FileServerService.fsDownloadHash', () => {
  it('extracts base64 from the file server downloadHash response', async () => {
    const base64 = 'aGVsbG8=';
    const service = serviceReturning({
      success: true,
      message_developer: { additional_info: [base64] },
    });

    assert.deepEqual(
      await service.fsDownloadHash({ fromRemotePath: 'test/path' }),
      { base64 },
    );
  });

  it('continues to accept a direct base64 result', async () => {
    const base64 = 'aGVsbG8=';
    const service = serviceReturning({ base64 });

    assert.deepEqual(
      await service.fsDownloadHash({ fromRemotePath: 'test/path' }),
      { base64 },
    );
  });

  it('rejects a response without base64 data', async () => {
    const service = serviceReturning({ success: true });

    await assert.rejects(
      service.fsDownloadHash({ fromRemotePath: 'test/path' }),
      (error: unknown) =>
        error instanceof FileServerException && error.getStatus() === 502,
    );
  });

  it('rejects additional_info from an unsuccessful result', async () => {
    const service = serviceReturning({
      success: false,
      message_developer: { additional_info: ['not-file-data'] },
    });

    await assert.rejects(
      service.fsDownloadHash({ fromRemotePath: 'test/path' }),
      (error: unknown) =>
        error instanceof FileServerException && error.getStatus() === 502,
    );
  });
});
