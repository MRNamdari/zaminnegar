# File Server SDK (NestJS + @nestjs/axios)

Typed client for the file server API (`/fileServer/*` = FTP, `/fileSystem/*` = file system).

## Install
```bash
npm i @nestjs/axios axios form-data
```
Copy this folder to `src/file-server`.

## Register
```ts
import { FileServerModule } from './file-server';

@Module({
  imports: [
    FileServerModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => ({
        baseUrl: cfg.getOrThrow('FILE_SERVER_URL'),
        token: () => cfg.getOrThrow('FILE_SERVER_TOKEN'), // string or (async) function
        defaultSystemName: 'mail-server',                // 2-30 chars; can also be passed per call
      }),
    }),
  ],
})
export class AppModule {}
```
`FileServerModule.register({ ... })` works the same with static options.

## Use
```ts
constructor(private readonly files: FileServerService) {}

// uploads take `files` (1-10) and return the unwrapped `result`
const [saved] = await this.files.fsUploadBase64({
  files: { data: file.buffer, filename: file.originalname, mimeType: file.mimetype },
  createThumbnail: true,
});
saved.fromRemotePath; saved.thumbnailPath;

// encrypted storage: exactly one file
const { fromRemotePath } = await this.files.fsUploadAndHash({ file: { ... } });
const { base64 } = await this.files.fsDownloadHash({ fromRemotePath });
await this.files.fsDeleteHash({ fromRemotePath }); // -> true

const { RemotePath } = await this.files.ftpUpload({ files: [f1, f2] }); // note capital R (API's own)
```

## Notes
- **`sreviceType`** (the API's spelling) is set by the SDK: `ftp` on `/fileServer/*`, `fs` on `/fileSystem/*`. It is not an input.
- **Envelope:** the API answers `{ success, result, message }`. The SDK returns `result` and throws `FileServerException`
  (an `HttpException`, details in `.details`) when `success` is false, the HTTP call fails, or the body is not an envelope.
- **Not wrapped by the API:** `fsGetThumbnailBase64`, `fsDeleteThumbnailBase64`, `fsDeleteRaw` return the raw body.
  The spec types the last two only as `object` with example `true`.
- **Typed `result`:** upload/download/delete endpoints of `/fileSystem` are typed; the `/fileServer` list/download/delete/size/pwd
  results are untyped in the spec, so they are generic: `ftpList<MyType>(...)`.
- `systemName` is validated (2-30 characters) before the request is sent.
- Every method takes an optional last argument (`FileServerRequestConfig`) for `timeout`, `signal`, headers, ...

## CQRS layer (optional)
Requires `@nestjs/cqrs`. Import from `./file-server/cqrs`; the core SDK does not depend on it.

```ts
@Module({
  imports: [
    CqrsModule.forRoot(), // v10: imports: [CqrsModule]
    FileServerCqrsModule.registerAsync({ /* same options as above */ }),
  ],
})
export class AppModule {}

await this.commandBus.execute(new FsUploadAndHashCommand({ file }));
const { base64 } = await this.queryBus.execute(new FsDownloadHashQuery({ fromRemotePath }));
```
Commands (write): FtpUpload, FtpDownload, FtpDelete, FsUploadBase64, FsUploadRaw, FsUploadAndHash,
FsDeleteBase64, FsDelete, FsDeleteHash, FsDeleteRaw, FsDeleteThumbnailBase64.
Queries (read): FtpList, FtpFileSize, FtpPwd, FsDownloadBase64, FsDownloadHash, FsGetThumbnailBase64.
