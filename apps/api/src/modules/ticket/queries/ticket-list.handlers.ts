import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { PaginatedResult } from '@/common/utils/paginate';
import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import type { QueryScope } from '../../auth/access/query-scope';
import { Action, Resource, Target } from '../../auth/permissions';
import type { Ticket } from '../entities/ticket.entity';
import { TicketRepository, type TicketListFilter } from '../repositories/ticket.repository';
import { GetAllTicketsQuery } from './get-all-tickets.query';
import { GetOwnerTicketsQuery } from './get-owner-tickets.query';

/** What the caller may read, in the project asked for if one was. The scope is built here, from the caller. */
function readScope(policy: AccessPolicyService, actor: GetAllTicketsQuery['actor'], filter: TicketListFilter): QueryScope {
  return policy.queryScope(actor, Action.read, Resource.ticket, filter.projectId ? [filter.projectId] : null);
}

/** Only the tickets of the caller's own owner records: `any` and `own` grants reach them, `others` grants do not. */
export const narrowToOwn = (scope: QueryScope): QueryScope => ({
  ...scope,
  grants: scope.grants.filter((grant) => grant.target !== Target.others).map((grant) => ({ ...grant, target: Target.own })),
});

@QueryHandler(GetOwnerTicketsQuery)
export class GetOwnerTicketsHandler implements IQueryHandler<GetOwnerTicketsQuery, PaginatedResult<Ticket>> {
  constructor(
    private readonly tickets: TicketRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  execute({ actor, filter }: GetOwnerTicketsQuery): Promise<PaginatedResult<Ticket>> {
    return this.tickets.findPage(filter, narrowToOwn(readScope(this.policy, actor, filter)), 'created');
  }
}

@QueryHandler(GetAllTicketsQuery)
export class GetAllTicketsHandler implements IQueryHandler<GetAllTicketsQuery, PaginatedResult<Ticket>> {
  constructor(
    private readonly tickets: TicketRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  execute({ actor, filter }: GetAllTicketsQuery): Promise<PaginatedResult<Ticket>> {
    return this.tickets.findPage(filter, readScope(this.policy, actor, filter), 'activity');
  }
}
