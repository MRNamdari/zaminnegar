import { HttpException, HttpStatus } from '@nestjs/common';
import { isAxiosError } from 'axios';

export class FileServerException extends HttpException {
  constructor(
    message: string,
    status: number = HttpStatus.INTERNAL_SERVER_ERROR,
    public readonly details?: unknown,
  ) {
    super({ statusCode: status, message, details }, status);
  }

  static from(error: unknown): FileServerException {
    if (error instanceof FileServerException) return error;

    if (isAxiosError(error)) {
      const status = error.response?.status ?? HttpStatus.BAD_GATEWAY;
      const data: any = error.response?.data;
      const message =
        (typeof data === 'string' && data) ||
        data?.message ||
        error.message ||
        'File server request failed';
      return new FileServerException(
        Array.isArray(message) ? message.join(', ') : String(message),
        status,
        data,
      );
    }

    return new FileServerException(
      error instanceof Error ? error.message : 'Unknown file server error',
    );
  }
}
