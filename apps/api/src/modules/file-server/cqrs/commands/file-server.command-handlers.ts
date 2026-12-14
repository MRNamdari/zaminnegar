import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { FileServerService } from '../../file-server.service';
import { FtpUploadCommand, FtpDownloadCommand, FtpDeleteCommand, FsUploadBase64Command, FsUploadRawCommand, FsUploadAndHashCommand, FsDeleteBase64Command, FsDeleteCommand, FsDeleteHashCommand, FsDeleteRawCommand, FsDeleteThumbnailBase64Command } from './file-server.commands';

@CommandHandler(FtpUploadCommand)
export class FtpUploadCommandHandler implements ICommandHandler<FtpUploadCommand> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FtpUploadCommand) {
    return this.files.ftpUpload(params);
  }
}

@CommandHandler(FtpDownloadCommand)
export class FtpDownloadCommandHandler implements ICommandHandler<FtpDownloadCommand> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FtpDownloadCommand) {
    return this.files.ftpDownload(params);
  }
}

@CommandHandler(FtpDeleteCommand)
export class FtpDeleteCommandHandler implements ICommandHandler<FtpDeleteCommand> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FtpDeleteCommand) {
    return this.files.ftpDelete(params);
  }
}

@CommandHandler(FsUploadBase64Command)
export class FsUploadBase64CommandHandler implements ICommandHandler<FsUploadBase64Command> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FsUploadBase64Command) {
    return this.files.fsUploadBase64(params);
  }
}

@CommandHandler(FsUploadRawCommand)
export class FsUploadRawCommandHandler implements ICommandHandler<FsUploadRawCommand> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FsUploadRawCommand) {
    return this.files.fsUploadRaw(params);
  }
}

@CommandHandler(FsUploadAndHashCommand)
export class FsUploadAndHashCommandHandler implements ICommandHandler<FsUploadAndHashCommand> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FsUploadAndHashCommand) {
    return this.files.fsUploadAndHash(params);
  }
}

@CommandHandler(FsDeleteBase64Command)
export class FsDeleteBase64CommandHandler implements ICommandHandler<FsDeleteBase64Command> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FsDeleteBase64Command) {
    return this.files.fsDeleteBase64(params);
  }
}

@CommandHandler(FsDeleteCommand)
export class FsDeleteCommandHandler implements ICommandHandler<FsDeleteCommand> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FsDeleteCommand) {
    return this.files.fsDelete(params);
  }
}

@CommandHandler(FsDeleteHashCommand)
export class FsDeleteHashCommandHandler implements ICommandHandler<FsDeleteHashCommand> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FsDeleteHashCommand) {
    return this.files.fsDeleteHash(params);
  }
}

@CommandHandler(FsDeleteRawCommand)
export class FsDeleteRawCommandHandler implements ICommandHandler<FsDeleteRawCommand> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FsDeleteRawCommand) {
    return this.files.fsDeleteRaw(params);
  }
}

@CommandHandler(FsDeleteThumbnailBase64Command)
export class FsDeleteThumbnailBase64CommandHandler implements ICommandHandler<FsDeleteThumbnailBase64Command> {
  constructor(private readonly files: FileServerService) {}
  execute({ params }: FsDeleteThumbnailBase64Command) {
    return this.files.fsDeleteThumbnailBase64(params);
  }
}

export const FileServerCommandHandlers = [
  FtpUploadCommandHandler,
  FtpDownloadCommandHandler,
  FtpDeleteCommandHandler,
  FsUploadBase64CommandHandler,
  FsUploadRawCommandHandler,
  FsUploadAndHashCommandHandler,
  FsDeleteBase64CommandHandler,
  FsDeleteCommandHandler,
  FsDeleteHashCommandHandler,
  FsDeleteRawCommandHandler,
  FsDeleteThumbnailBase64CommandHandler,
];
