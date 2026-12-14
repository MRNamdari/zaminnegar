import { DynamicModule, Module } from '@nestjs/common';
import { FileServerModule } from '../file-server.module';
import {
  FileServerModuleAsyncOptions,
  FileServerModuleOptions,
} from '../file-server.interfaces';
import { FileServerCommandHandlers } from './commands';
import { FileServerQueryHandlers } from './queries';

/**
 * Registers FileServerModule + all command/query handlers.
 * Requires CqrsModule to be set up somewhere in your app
 * (CqrsModule.forRoot() in @nestjs/cqrs v11, or CqrsModule imported in v10).
 */
@Module({})
export class FileServerCqrsModule {
  static register(options: FileServerModuleOptions): DynamicModule {
    return {
      module: FileServerCqrsModule,
      imports: [FileServerModule.register(options)],
      providers: [...FileServerCommandHandlers, ...FileServerQueryHandlers],
      exports: [FileServerModule],
    };
  }

  static registerAsync(options: FileServerModuleAsyncOptions): DynamicModule {
    return {
      module: FileServerCqrsModule,
      imports: [FileServerModule.registerAsync(options)],
      providers: [...FileServerCommandHandlers, ...FileServerQueryHandlers],
      exports: [FileServerModule],
    };
  }
}
