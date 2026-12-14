import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { FileServerService } from '../../file-server.service';
import { FtpListQuery, FtpFileSizeQuery, FtpPwdQuery, FsDownloadBase64Query, FsDownloadHashQuery, FsGetThumbnailBase64Query } from './file-server.queries';

@QueryHandler(FtpListQuery)
export class FtpListQueryHandler implements IQueryHandler<FtpListQuery> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FtpListQuery) {
    return this.files.ftpList(params);
  }
}

@QueryHandler(FtpFileSizeQuery)
export class FtpFileSizeQueryHandler implements IQueryHandler<FtpFileSizeQuery> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FtpFileSizeQuery) {
    return this.files.ftpFileSize(params);
  }
}

@QueryHandler(FtpPwdQuery)
export class FtpPwdQueryHandler implements IQueryHandler<FtpPwdQuery> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FtpPwdQuery) {
    return this.files.ftpPwd(params);
  }
}

@QueryHandler(FsDownloadBase64Query)
export class FsDownloadBase64QueryHandler implements IQueryHandler<FsDownloadBase64Query> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FsDownloadBase64Query) {
    return this.files.fsDownloadBase64(params);
  }
}

@QueryHandler(FsDownloadHashQuery)
export class FsDownloadHashQueryHandler implements IQueryHandler<FsDownloadHashQuery> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FsDownloadHashQuery) {
    return this.files.fsDownloadHash(params);
  }
}

@QueryHandler(FsGetThumbnailBase64Query)
export class FsGetThumbnailBase64QueryHandler implements IQueryHandler<FsGetThumbnailBase64Query> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FsGetThumbnailBase64Query) {
    return this.files.fsGetThumbnailBase64(params);
  }
}

export const FileServerQueryHandlers = [
  FtpListQueryHandler,
  FtpFileSizeQueryHandler,
  FtpPwdQueryHandler,
  FsDownloadBase64QueryHandler,
  FsDownloadHashQueryHandler,
  FsGetThumbnailBase64QueryHandler,
];
