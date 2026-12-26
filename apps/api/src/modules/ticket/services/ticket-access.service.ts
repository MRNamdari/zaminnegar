import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import type { Principal, ResourceAttributes } from '../../auth/auth.types';
import { Action, Resource } from '../../auth/permissions';
import { OwnerRepository } from '../../owner/repositories/owner.repository';
import type { Ticket } from '../entities/ticket.entity';
import { TicketNotFoundError } from '../errors';

/**
 * Who may do what to a ticket that has been loaded. The guard decides on the row it read; this decides again on the
 * row a handler holds (under its lock, for commands), and also keeps the queries safe when they are reached some
 * other way than through the controller.
 */
@Injectable()
export class TicketAccessService {
  constructor(
    private readonly owners: OwnerRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  /** The user account of the owner the ticket is for. */
  async ownerUserId(ticket: Pick<Ticket, 'ownerId'>, manager?: EntityManager): Promise<string | null> {
    return (await this.owners.findById(ticket.ownerId, manager))?.userId ?? null;
  }

  attributes(ticket: Pick<Ticket, 'projectId' | 'status'>, isOwn: boolean): ResourceAttributes {
    return { ...projectAttributes(Resource.ticket, ticket.projectId, isOwn), status: ticket.status };
  }

  /**
   * Throws unless the caller may `action` this ticket. A caller who may not even read it is told it does not exist,
   * like everywhere else, so ids cannot be probed; one who may read but not `action` it is told they may not.
   * Returns whether the ticket is the caller's own (a ticket is, when the owner record it is for is the caller's), and
   * the owner's user.
   */
  async assertCan(actor: Principal, action: Action, ticket: Ticket, manager?: EntityManager): Promise<{ isOwn: boolean; ownerUserId: string | null }> {
    const ownerUserId = await this.ownerUserId(ticket, manager);
    const isOwn = ownerUserId !== null && ownerUserId === actor.user.id;
    const attributes = this.attributes(ticket, isOwn);
    if (!this.policy.can(actor, Action.read, Resource.ticket, attributes)) throw new TicketNotFoundError(ticket.id);
    if (action !== Action.read) this.policy.assertCan(actor, action, Resource.ticket, attributes);
    return { isOwn, ownerUserId };
  }
}
