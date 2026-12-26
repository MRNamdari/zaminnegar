import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository, type SelectQueryBuilder } from 'typeorm';
import { BaseRepository } from '@/common/base/base.repository';
import type { TicketStatus } from '@/common/enums/ticket-status.enum';
import type { TicketSubject } from '@/common/enums/ticket-subject.enum';
import { paginate, PaginatedResult } from '@/common/utils/paginate';
import { QueryScopeService, type QueryScope } from '../../auth/access/query-scope';
import { Ticket } from '../entities/ticket.entity';

export interface TicketListFilter {
  projectId?: string;
  parcelId?: string;
  status?: TicketStatus;
  subject?: TicketSubject;
  page: number;
  limit: number;
}

/** `created`: newest ticket first (an owner's list). `activity`: most recently active first (the staff's queue). */
export type TicketOrder = 'created' | 'activity';

@Injectable()
export class TicketRepository extends BaseRepository<Ticket> {
  constructor(
    @InjectRepository(Ticket) repository: Repository<Ticket>,
    private readonly scopes: QueryScopeService,
  ) {
    super(repository);
  }

  /**
   * `SELECT ... FOR UPDATE`, inside a transaction. Every command that writes to a ticket (a message, a status change,
   * the close) takes this lock first, so they run one after the other: a message cannot slip in behind a close, and
   * two status changes cannot both be decided on the same status. It must come before anything else touches the
   * ticket: writers that take weaker locks first deadlock.
   */
  findByIdForUpdate(id: string, manager: EntityManager): Promise<Ticket | null> {
    return this.repo(manager)
      .createQueryBuilder('ticket')
      .setLock('pessimistic_write')
      .where('ticket.id = :id', { id })
      .getOne();
  }

  /** Records activity: lists show the most recently active tickets first. */
  async touch(id: string, manager: EntityManager): Promise<void> {
    await this.repo(manager).createQueryBuilder().update(Ticket).set({ updatedAt: () => 'now()' }).where('id = :id', { id }).execute();
  }

  /** The ticket with what a reader needs to place it: project, parcel and owner by name, nothing else of them. */
  findDetailById(id: string, manager?: EntityManager): Promise<Ticket | null> {
    return this.withPlace(this.repo(manager).createQueryBuilder('ticket'))
      .leftJoin('ticket.project', 'project')
      .addSelect(['project.id', 'project.name'])
      .loadRelationCountAndMap('ticket.messageCount', 'ticket.messages')
      .where('ticket.id = :id', { id })
      .getOne();
  }

  /**
   * A page of the tickets `scope` allows, without their conversations: each has its parcel and owner by name and the
   * number of messages (one query for the whole page, not one per ticket).
   */
  findPage(filter: TicketListFilter, scope: QueryScope, order: TicketOrder): Promise<PaginatedResult<Ticket>> {
    const qb = this.withPlace(this.repository.createQueryBuilder('ticket')).loadRelationCountAndMap('ticket.messageCount', 'ticket.messages');

    this.scopes.apply(qb, scope, 'ticket');
    if (filter.projectId) qb.andWhere('ticket.projectId = :projectId', { projectId: filter.projectId });
    if (filter.parcelId) qb.andWhere('ticket.parcelId = :parcelId', { parcelId: filter.parcelId });
    if (filter.status) qb.andWhere('ticket.status = :status', { status: filter.status });
    if (filter.subject) qb.andWhere('ticket.subject = :subject', { subject: filter.subject });
    if (order === 'created') qb.orderBy('ticket.createdAt', 'DESC');
    else qb.orderBy('ticket.updatedAt', 'DESC');
    qb.addOrderBy('ticket.id', 'ASC');
    return paginate(qb, filter);
  }

  /** Parcel and owner through the share, only their id and name (never the owner's national id). */
  private withPlace(qb: SelectQueryBuilder<Ticket>): SelectQueryBuilder<Ticket> {
    return qb
      .leftJoin('ticket.ownership', 'ownership')
      .leftJoin('ownership.parcel', 'parcel')
      .leftJoin('ownership.owner', 'owner')
      .addSelect(['ownership.parcelId', 'ownership.ownerId', 'parcel.id', 'parcel.name', 'owner.id', 'owner.name']);
  }
}
