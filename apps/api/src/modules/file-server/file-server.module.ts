import { HttpModule } from '@nestjs/axios';
import { DynamicModule, Module, Provider } from '@nestjs/common';
import { FILE_SERVER_OPTIONS } from './file-server.constants';
import {
  FileServerModuleAsyncOptions,
  FileServerModuleOptions,
} from './file-server.interfaces';
import { FileServerService } from './file-server.service';

@Module({})
export class FileServerModule {
  static register(options: FileServerModuleOptions): DynamicModule {
    return {
      module: FileServerModule,
      global: options.isGlobal,
      imports: [HttpModule.register({})],
      providers: [{ provide: FILE_SERVER_OPTIONS, useValue: options }, FileServerService],
      exports: [FileServerService],
    };
  }

  static registerAsync(options: FileServerModuleAsyncOptions): DynamicModule {
    const optionsProvider: Provider = {
      provide: FILE_SERVER_OPTIONS,
      useFactory: options.useFactory,
      inject: options.inject ?? [],
    };
    return {
      module: FileServerModule,
      global: options.isGlobal,
      imports: [...(options.imports ?? []), HttpModule.register({})],
      providers: [optionsProvider, FileServerService],
      exports: [FileServerService],
    };
  }
}
