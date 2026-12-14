import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  StreamableFile,
  ValidationPipe,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiBody, ApiConsumes, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { ApiPaginatedResponse } from '@/common/decorators/api-paginated-response.decorator';
import { PaginatedResponseDto } from '@/common/dto/paginated-response.dto';
import type { PaginatedResult } from '@/common/utils/paginate';
import type { QueryScope } from '../auth/access/query-scope';
import type { Principal } from '../auth/auth.types';
import { AccessScope, ApiSessionAuth, CurrentPrincipal, RequirePermission } from '../auth/decorators/access.decorators';
import { ApiErrorResponse } from '../auth/decorators/api-error-responses.decorator';
import { Action, Resource } from '../auth/permissions';
import { ApproveDocumentCommand } from './commands/approve-document.command';
import { CreateDocumentCommand } from './commands/create-document.command';
import { DeleteDocumentCommand } from './commands/delete-document.command';
import { RejectDocumentCommand } from './commands/reject-document.command';
import { ReviewDocumentCommand } from './commands/review-document.command';
import { UpdateDocumentCommand } from './commands/update-document.command';
import { DOCUMENT_CONFIG, type DocumentConfig } from './document.config';
import { CreateDocumentDto } from './dto/create-document.dto';
import { DocumentQueryDto } from './dto/document-query.dto';
import { DocumentResponseDto } from './dto/document-response.dto';
import { RejectDocumentDto } from './dto/reject-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { Document } from './entities/document.entity';
import { GetDocumentFileQuery, type DocumentFile } from './queries/get-document-file.query';
import { GetDocumentQuery } from './queries/get-document.query';
import { ListDocumentsQuery } from './queries/list-documents.query';
import { attachmentDisposition, inspectDocumentFile } from './utils/document-file';
import { readDocumentUpload } from './utils/read-document-upload';

@ApiTags('documents')
@ApiSessionAuth()
@Controller()
export class DocumentController {
  /** The text fields of an upload are validated like a JSON body would be. */
  private readonly validation = new ValidationPipe({ whitelist: true, transform: true });

  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Inject(DOCUMENT_CONFIG) private readonly config: DocumentConfig,
  ) {}

  @Post('parcels/:parcelId/documents')
  @RequirePermission(Resource.document, Action.create, { idOf: Resource.parcel, param: 'parcelId' })
  @ApiOperation({
    summary: 'Upload a document for a share in a parcel',
    description:
      'multipart/form-data with one `file` (PDF, JPG, JPEG, PNG or TIFF) plus `title` and, optionally, `description` and `ownerId`. ' +
      'Without `ownerId` the document is for the caller\'s own owner record in the parcel\'s project. The owner must hold a share in the parcel. ' +
      'The document starts as `pending`.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'title'],
      properties: {
        file: { type: 'string', format: 'binary' },
        title: { type: 'string', maxLength: 200 },
        description: { type: 'string', maxLength: 2000 },
        ownerId: { type: 'string', format: 'uuid' },
      },
    },
  })
  @ApiCreatedResponse({ type: DocumentResponseDto })
  @ApiErrorResponse(404, 'Parcel, owner or share not found')
  @ApiErrorResponse(422, 'The owner has no share in the parcel / belongs to another project / no owner record (`DOCUMENT_OWNER_REQUIRED`)')
  async create(
    @Param('parcelId', ParseUUIDPipe) parcelId: string,
    @Req() req: FastifyRequest,
    @CurrentPrincipal() actor: Principal,
  ): Promise<DocumentResponseDto> {
    const upload = await readDocumentUpload(req, this.config.maxFileBytes);
    const dto = await this.validation.transform(upload.fields, { type: 'body', metatype: CreateDocumentDto });
    const type = inspectDocumentFile(upload.file.buffer, upload.file.fileName);

    const document = await this.commandBus.execute<CreateDocumentCommand, Document>(
      new CreateDocumentCommand(actor, parcelId, {
        title: dto.title,
        description: dto.description,
        ownerId: dto.ownerId,
        file: { buffer: upload.file.buffer, fileName: upload.file.fileName, mimeType: type.mime, extension: type.extension },
      }),
    );
    return DocumentResponseDto.from(document);
  }

  @Get('documents')
  @RequirePermission(Resource.document, Action.read, { scope: 'query' })
  @ApiOperation({
    summary: 'List documents',
    description: 'Filter by project, parcel, owner, status or title. Owners see their own documents; project members see the project\'s (e.g. `status=pending` is the review queue).',
  })
  @ApiPaginatedResponse(DocumentResponseDto)
  async list(
    @Query() query: DocumentQueryDto,
    @AccessScope() scope: QueryScope,
  ): Promise<PaginatedResponseDto<DocumentResponseDto>> {
    const result = await this.queryBus.execute<ListDocumentsQuery, PaginatedResult<Document>>(new ListDocumentsQuery(query, scope));
    return PaginatedResponseDto.of(result, DocumentResponseDto.from);
  }

  @Get('documents/:id')
  @RequirePermission(Resource.document, Action.read)
  @ApiOperation({ summary: 'Get a document (metadata)' })
  @ApiOkResponse({ type: DocumentResponseDto })
  @ApiErrorResponse(404, 'Document not found')
  async get(@Param('id', ParseUUIDPipe) id: string): Promise<DocumentResponseDto> {
    const document = await this.queryBus.execute<GetDocumentQuery, Document>(new GetDocumentQuery(id));
    return DocumentResponseDto.from(document);
  }

  @Get('documents/:id/file')
  @RequirePermission(Resource.document, Action.read)
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiOperation({
    summary: 'Download the file of a document',
    description: 'The API fetches the file from the file server (which decrypts it), verifies its hash and streams it.',
  })
  @ApiProduces('application/pdf', 'image/jpeg', 'image/png', 'image/tiff')
  @ApiOkResponse({ description: 'The file', schema: { type: 'string', format: 'binary' } })
  @ApiErrorResponse(404, 'Document not found')
  async download(@Param('id', ParseUUIDPipe) id: string): Promise<StreamableFile> {
    const file = await this.queryBus.execute<GetDocumentFileQuery, DocumentFile>(new GetDocumentFileQuery(id));
    return new StreamableFile(file.buffer, {
      type: file.mimeType,
      disposition: attachmentDisposition(file.fileName),
      length: file.buffer.length,
    });
  }

  @Patch('documents/:id')
  @RequirePermission(Resource.document, Action.update)
  @ApiOperation({
    summary: 'Change the title and/or description of a document',
    description: 'An owner can do this only until the document is approved. The file itself never changes: delete the document and upload a new one.',
  })
  @ApiOkResponse({ type: DocumentResponseDto })
  @ApiErrorResponse(404, 'Document not found')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDocumentDto,
    @CurrentPrincipal() actor: Principal,
  ): Promise<DocumentResponseDto> {
    const document = await this.commandBus.execute<UpdateDocumentCommand, Document>(new UpdateDocumentCommand(actor, id, dto));
    return DocumentResponseDto.from(document);
  }

  @Delete('documents/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission(Resource.document, Action.delete)
  @ApiOperation({
    summary: 'Delete a document',
    description: 'A soft delete: the record and the file are kept, the document just disappears from every read. An owner can do this only until the document is approved.',
  })
  @ApiNoContentResponse({ description: 'Deleted' })
  @ApiErrorResponse(404, 'Document not found')
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() actor: Principal): Promise<void> {
    await this.commandBus.execute<DeleteDocumentCommand, void>(new DeleteDocumentCommand(actor, id));
  }

  @Post('documents/:id/review')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(Resource.document, Action.review)
  @ApiOperation({ summary: 'Pick a pending document up for review (pending -> review)' })
  @ApiOkResponse({ type: DocumentResponseDto })
  @ApiErrorResponse(409, 'The document is not pending (`INVALID_DOCUMENT_TRANSITION`)')
  async review(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() actor: Principal): Promise<DocumentResponseDto> {
    const document = await this.commandBus.execute<ReviewDocumentCommand, Document>(new ReviewDocumentCommand(actor, id));
    return DocumentResponseDto.from(document);
  }

  @Post('documents/:id/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(Resource.document, Action.approve)
  @ApiOperation({ summary: 'Approve a document (pending | review -> approved); the owner can no longer change it' })
  @ApiOkResponse({ type: DocumentResponseDto })
  @ApiErrorResponse(409, 'The document is already decided (`INVALID_DOCUMENT_TRANSITION`)')
  async approve(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() actor: Principal): Promise<DocumentResponseDto> {
    const document = await this.commandBus.execute<ApproveDocumentCommand, Document>(new ApproveDocumentCommand(actor, id));
    return DocumentResponseDto.from(document);
  }

  @Post('documents/:id/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(Resource.document, Action.reject)
  @ApiOperation({ summary: 'Reject a document with a reason (pending | review -> rejected)' })
  @ApiOkResponse({ type: DocumentResponseDto })
  @ApiErrorResponse(409, 'The document is already decided (`INVALID_DOCUMENT_TRANSITION`)')
  async reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectDocumentDto,
    @CurrentPrincipal() actor: Principal,
  ): Promise<DocumentResponseDto> {
    const document = await this.commandBus.execute<RejectDocumentCommand, Document>(new RejectDocumentCommand(actor, id, dto.reason));
    return DocumentResponseDto.from(document);
  }
}
