import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ResourceAccessRegistry } from '../auth/access/resource-access';
import { FileServerModule } from '../file-server';
import { Owner } from '../owner/entities/owner.entity';
import { OwnerRepository } from '../owner/repositories/owner.repository';
import { ParcelModule } from '../parcel/parcel.module';
import { DocumentCommandHandlers } from './commands';
import { DOCUMENT_CONFIG, loadDocumentConfig } from './document.config';
import { DocumentController } from './document.controller';
import { documentAccess } from './document.access';
import { Document } from './entities/document.entity';
import { DocumentQueryHandlers } from './queries';
import { DocumentRepository } from './repositories/document.repository';
import { DocumentStorageService } from './services/document-storage.service';
import { DocumentWorkflowService } from './services/document-workflow.service';

@Module({
  controllers: [DocumentController],
  imports: [
    CqrsModule,
    TypeOrmModule.forFeature([Document, Owner]),
    ParcelModule, // ParcelRepository, ParcelOwnershipRepository
    // FILE_SERVER_URL, FILE_SERVER_TOKEN, FILE_SERVER_SYSTEM_NAME
    FileServerModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        baseUrl: config.getOrThrow<string>('FILE_SERVER_URL'),
        token: config.getOrThrow<string>('FILE_SERVER_TOKEN'),
        defaultSystemName: config.getOrThrow<string>('FILE_SERVER_SYSTEM_NAME'),
      }),
    }),
  ],
  providers: [
    DocumentRepository,
    OwnerRepository,
    DocumentStorageService,
    DocumentWorkflowService,
    { provide: DOCUMENT_CONFIG, inject: [ConfigService], useFactory: loadDocumentConfig },
    ...DocumentCommandHandlers,
    ...DocumentQueryHandlers,
  ],
  exports: [DocumentRepository],
})
export class DocumentModule {
  constructor(registry: ResourceAccessRegistry) {
    registry.register(documentAccess);
  }
}
