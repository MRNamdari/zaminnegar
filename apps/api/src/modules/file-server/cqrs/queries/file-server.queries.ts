import { IQuery } from '@nestjs/cqrs';
import {
  FsPathParams,
  FtpFileRemotePathParams,
  FtpListParams,
  FtpPwdParams,
} from '../../file-server.interfaces';

export class FtpListQuery implements IQuery {
  constructor(public readonly params: FtpListParams) {}
}

export class FtpFileSizeQuery implements IQuery {
  constructor(public readonly params: FtpFileRemotePathParams) {}
}

export class FtpPwdQuery implements IQuery {
  constructor(public readonly params: FtpPwdParams) {}
}

export class FsDownloadBase64Query implements IQuery {
  constructor(public readonly params: FsPathParams) {}
}

export class FsDownloadHashQuery implements IQuery {
  constructor(public readonly params: FsPathParams) {}
}

export class FsGetThumbnailBase64Query implements IQuery {
  constructor(public readonly params: FsPathParams) {}
}
