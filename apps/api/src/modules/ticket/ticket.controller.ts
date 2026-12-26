import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiPaginatedResponse } from '@/common/decorators/api-paginated-response.decorator';
import { PaginatedResponseDto } from '@/common/dto/paginated-response.dto';
import type { PaginatedResult } from '@/common/utils/paginate';
import type { Principal } from '../auth/auth.types';
import { ApiSessionAuth, AuthenticatedOnly, CurrentPrincipal, RequirePermission } from '../auth/decorators/access.decorators';
import { ApiErrorResponse } from '../auth/decorators/api-error-responses.decorator';
import { Action, Resource } from '../auth/permissions';
import { ChangeTicketStatusCommand } from './commands/change-ticket-status.command';
import { CloseTicketCommand } from './commands/close-ticket.command';
import { CreateTicketCommand } from './commands/create-ticket.command';
import { SendTicketMessageCommand } from './commands/send-ticket-message.command';
import { ChangeTicketStatusDto } from './dto/change-ticket-status.dto';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { SendTicketMessageDto } from './dto/send-ticket-message.dto';
import { TicketMessageResponseDto } from './dto/ticket-message-response.dto';
import { TicketQueryDto } from './dto/ticket-query.dto';
import { CreateTicketResponseDto, TicketResponseDto } from './dto/ticket-response.dto';
import { TicketSubjectResponseDto } from './dto/ticket-subject-response.dto';
import type { TicketMessage } from './entities/ticket-message.entity';
import type { Ticket } from './entities/ticket.entity';
import { GetAllTicketsQuery } from './queries/get-all-tickets.query';
import { GetOwnerTicketsQuery } from './queries/get-owner-tickets.query';
import { GetTicketMessagesQuery } from './queries/get-ticket-messages.query';
import { GetTicketQuery } from './queries/get-ticket.query';
import type { TicketListFilter } from './repositories/ticket.repository';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

@ApiTags('tickets')
@ApiSessionAuth()
@Controller('tickets')
export class TicketController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  // Declared before `:id`, which would otherwise take "subjects" for an id.
  @Get('subjects')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'The subjects a ticket can have', description: 'A fixed list. Send `value` when opening a ticket; `label` is for display.' })
  @ApiOkResponse({ type: [TicketSubjectResponseDto] })
  subjects(): TicketSubjectResponseDto[] {
    return TicketSubjectResponseDto.all();
  }

  @Post()
  @RequirePermission(Resource.ticket, Action.create, { scope: 'body' })
  @ApiOperation({
    summary: 'Open a ticket about one of your parcels',
    description:
      'For the caller\'s own share in the parcel (the owner is never sent). `content` becomes the first message; ' +
      '`documentIds` are documents you uploaded beforehand for this parcel (`POST /parcels/:parcelId/documents`). Only owners open tickets.',
  })
  @ApiCreatedResponse({ type: CreateTicketResponseDto })
  @ApiErrorResponse(403, 'Not an owner (`PERMISSION_DENIED`)')
  @ApiErrorResponse(404, 'Project or parcel not found, or the owner holds no share in the parcel')
  @ApiErrorResponse(422, 'Parcel of another project / empty message (`TICKET_MESSAGE_EMPTY`) / documents that cannot be attached (`TICKET_DOCUMENT_NOT_ATTACHABLE`)')
  async create(@Body() dto: CreateTicketDto, @CurrentPrincipal() actor: Principal): Promise<CreateTicketResponseDto> {
    const created = await this.commandBus.execute<CreateTicketCommand, Ticket>(
      new CreateTicketCommand(actor, {
        projectId: dto.projectId,
        parcelId: dto.parcelId,
        subject: dto.subject,
        title: dto.title,
        content: dto.content,
        documentIds: dto.documentIds,
      }),
    );
    const ticket = await this.detail(actor, created.id);
    return CreateTicketResponseDto.of(ticket, (created.messages as TicketMessage[])[0]);
  }

  @Get()
  @RequirePermission(Resource.ticket, Action.read, { scope: 'query' })
  @ApiOperation({
    summary: 'List tickets',
    description:
      'Without `mine`: the tickets the caller may read, most recently active first (staff: other owners\' tickets; an owner: their own). ' +
      'With `mine=true`: only the tickets the caller opened as an owner, newest first. Conversations are not included.',
  })
  @ApiPaginatedResponse(TicketResponseDto)
  async list(@Query() query: TicketQueryDto, @CurrentPrincipal() actor: Principal): Promise<PaginatedResponseDto<TicketResponseDto>> {
    const filter: TicketListFilter = {
      projectId: query.projectId,
      parcelId: query.parcelId,
      status: query.status,
      subject: query.subject,
      page: query.page,
      limit: query.limit,
    };
    const result = await this.queryBus.execute<GetOwnerTicketsQuery | GetAllTicketsQuery, PaginatedResult<Ticket>>(
      query.mine ? new GetOwnerTicketsQuery(actor, filter) : new GetAllTicketsQuery(actor, filter),
    );
    return PaginatedResponseDto.of(result, TicketResponseDto.from);
  }

  @Get(':id')
  @RequirePermission(Resource.ticket, Action.read)
  @ApiOperation({ summary: 'Get a ticket (without its conversation)' })
  @ApiOkResponse({ type: TicketResponseDto })
  @ApiErrorResponse(404, 'Ticket not found')
  async get(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() actor: Principal): Promise<TicketResponseDto> {
    return TicketResponseDto.from(await this.detail(actor, id));
  }

  @Get(':id/messages')
  @RequirePermission(Resource.ticket, Action.read)
  @ApiOperation({ summary: 'The conversation of a ticket', description: 'Oldest message first, a page at a time. The first message is the owner\'s request.' })
  @ApiPaginatedResponse(TicketMessageResponseDto)
  @ApiErrorResponse(404, 'Ticket not found')
  async messages(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: PaginationQueryDto,
    @CurrentPrincipal() actor: Principal,
  ): Promise<PaginatedResponseDto<TicketMessageResponseDto>> {
    const result = await this.queryBus.execute<GetTicketMessagesQuery, PaginatedResult<TicketMessage>>(
      new GetTicketMessagesQuery(actor, id, { page: query.page, limit: query.limit }),
    );
    return PaginatedResponseDto.of(result, TicketMessageResponseDto.from);
  }

  @Post(':id/messages')
  @RequirePermission(Resource.ticket, Action.update)
  @ApiOperation({
    summary: 'Send a message',
    description:
      'The owner of the ticket, or staff who may answer tickets. The sender is the caller. `documentIds` must be documents the caller uploaded ' +
      'for the ticket\'s parcel and owner. A closed ticket takes no messages.',
  })
  @ApiCreatedResponse({ type: TicketMessageResponseDto })
  @ApiErrorResponse(404, 'Ticket not found')
  @ApiErrorResponse(409, 'The ticket is closed (`TICKET_CLOSED`)')
  @ApiErrorResponse(422, 'Empty message (`TICKET_MESSAGE_EMPTY`) / documents that cannot be attached (`TICKET_DOCUMENT_NOT_ATTACHABLE`)')
  async send(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SendTicketMessageDto,
    @CurrentPrincipal() actor: Principal,
  ): Promise<TicketMessageResponseDto> {
    const message = await this.commandBus.execute<SendTicketMessageCommand, TicketMessage>(
      new SendTicketMessageCommand(actor, id, { content: dto.content, documentIds: dto.documentIds }),
    );
    return TicketMessageResponseDto.from(message);
  }

  @Patch(':id/status')
  @RequirePermission(Resource.ticket, Action.update)
  @ApiOperation({ summary: 'Change the status of a ticket', description: 'Staff only. Only the transitions listed on `status` are allowed; a closed ticket never changes.' })
  @ApiOkResponse({ type: TicketResponseDto })
  @ApiErrorResponse(403, 'Not staff (`PERMISSION_DENIED`)')
  @ApiErrorResponse(404, 'Ticket not found')
  @ApiErrorResponse(409, 'Not an allowed transition (`INVALID_TICKET_TRANSITION`) / the ticket is closed (`TICKET_CLOSED`)')
  async changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeTicketStatusDto,
    @CurrentPrincipal() actor: Principal,
  ): Promise<TicketResponseDto> {
    await this.commandBus.execute<ChangeTicketStatusCommand, Ticket>(new ChangeTicketStatusCommand(actor, id, dto.status));
    return TicketResponseDto.from(await this.detail(actor, id));
  }

  @Post(':id/close')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(Resource.ticket, Action.update)
  @ApiOperation({ summary: 'Close a ticket', description: 'Staff only. Final: the ticket takes no more messages and is never reopened; an owner who needs more opens a new one.' })
  @ApiOkResponse({ type: TicketResponseDto })
  @ApiErrorResponse(403, 'Not staff (`PERMISSION_DENIED`)')
  @ApiErrorResponse(404, 'Ticket not found')
  @ApiErrorResponse(409, 'The ticket is already closed (`TICKET_CLOSED`)')
  async close(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() actor: Principal): Promise<TicketResponseDto> {
    await this.commandBus.execute<CloseTicketCommand, Ticket>(new CloseTicketCommand(actor, id));
    return TicketResponseDto.from(await this.detail(actor, id));
  }

  /** The ticket as a reader sees it, with the names a listing needs (what the commands return carries ids only). */
  private detail(actor: Principal, id: string): Promise<Ticket> {
    return this.queryBus.execute<GetTicketQuery, Ticket>(new GetTicketQuery(actor, id));
  }
}
