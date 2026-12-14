import { ICommand } from '@nestjs/cqrs';
import {
  FsPathParams,
  FsUploadAndHashParams,
  FsUploadParams,
  FtpDownloadParams,
  FtpFileRemotePathParams,
  FtpUploadParams,
} from '../../file-server.interfaces';

export class FtpUploadCommand implements ICommand {
  constructor(public readonly params: FtpUploadParams) {}
}

export class FtpDownloadCommand implements ICommand {
  constructor(public readonly params: FtpDownloadParams) {}
}

export class FtpDeleteCommand implements ICommand {
  constructor(public readonly params: FtpFileRemotePathParams) {}
}

export class FsUploadBase64Command implements ICommand {
  constructor(public readonly params: FsUploadParams) {}
}

export class FsUploadRawCommand implements ICommand {
  constructor(public readonly params: FsUploadParams) {}
}

export class FsUploadAndHashCommand implements ICommand {
  constructor(public readonly params: FsUploadAndHashParams) {}
}

export class FsDeleteBase64Command implements ICommand {
  constructor(public readonly params: FsPathParams) {}
}

export class FsDeleteCommand implements ICommand {
  constructor(public readonly params: FsPathParams) {}
}

export class FsDeleteHashCommand implements ICommand {
  constructor(public readonly params: FsPathParams) {}
}

export class FsDeleteRawCommand implements ICommand {
  constructor(public readonly params: FsPathParams) {}
}

export class FsDeleteThumbnailBase64Command implements ICommand {
  constructor(public readonly params: FsPathParams) {}
}
