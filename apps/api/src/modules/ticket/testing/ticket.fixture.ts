import type { DataSource, EntityManager } from 'typeorm';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import { TicketSubject } from '@/common/enums/ticket-subject.enum';
import { AbilityFactory } from '../../auth/abilities/ability.factory';
import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import { Action, ProjectRoleName, Resource, Target } from '../../auth/permissions';
import { P1, perm, principal, projectRole, registry } from '../../auth/testing/principal.fixture';
import { DocumentStatus } from '@/common/enums/document-status.enum';
import { TicketAccessService } from '../services/ticket-access.service';
import { TicketAttachmentService } from '../services/ticket-attachment.service';
import { TicketWorkflowService } from '../services/ticket-workflow.service';

/** Fixtures and fakes for the ticket specs: real authorization rules, in-memory repositories, a faithful fake transaction. */
export { P1 };
export const P2 = 'project-2';
export const OWNER_USER = 'user-1';
export const STAFF_USER = 'user-2';
export const OTHER_OWNER_USER = 'user-3';
export const VIEWER_USER = 'user-4';
export const STRANGER_USER = 'user-5';

export const PARCEL = 'parcel-1';
export const OTHER_PARCEL = 'parcel-2'; // in the project, but the owner holds no share in it
export const FOREIGN_PARCEL = 'parcel-3'; // in another project
export const OWNER = { id: 'owner-1', projectId: P1, userId: OWNER_USER };
export const OTHER_OWNER = { id: 'owner-2', projectId: P1, userId: OTHER_OWNER_USER };

/** What the `owner` role holds on tickets and on documents (see the Tickets and Documents migrations). */
export const OWNER_GRANTS = [
  perm(Resource.ticket, Action.create, Target.own),
  perm(Resource.ticket, Action.read, Target.own),
  perm(Resource.ticket, Action.update, Target.own),
  perm(Resource.document, Action.read, Target.own),
];
export const ownerPrincipal = principal([projectRole(P1, ProjectRoleName.owner, OWNER_GRANTS)], OWNER_USER);
export const otherOwnerPrincipal = principal([projectRole(P1, ProjectRoleName.owner, OWNER_GRANTS)], OTHER_OWNER_USER);
/** What `manager` holds. */
export const STAFF_GRANTS = [
  perm(Resource.ticket, Action.read, Target.others),
  perm(Resource.ticket, Action.update, Target.others),
  perm(Resource.document, Action.create, Target.others),
  perm(Resource.document, Action.read, Target.others),
];
export const staff = principal([projectRole(P1, 'manager', STAFF_GRANTS)], STAFF_USER);
/** What `viewer` holds: sees tickets, answers none. */
export const VIEWER_GRANTS = [perm(Resource.ticket, Action.read, Target.others), perm(Resource.document, Action.read, Target.others)];
export const viewer = principal([projectRole(P1, 'viewer', VIEWER_GRANTS)], VIEWER_USER);
export const stranger = principal([], STRANGER_USER);

export const policy = new AccessPolicyService(new AbilityFactory(registry()), registry());

const uuid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const DOC = {
  ownerUpload: uuid(1), // uploaded by the owner for the owner's share
  staffUpload: uuid(2), // uploaded by staff for the same owner and parcel
  otherParcel: uuid(3), // uploaded by the owner for another parcel
  otherOwner: uuid(4), // uploaded by the owner, but for another owner of the parcel
  uploadedByOther: uuid(5), // for the right parcel and owner, uploaded by the other owner's account
  deleted: uuid(6), // no longer exists as far as every read goes
  unknown: uuid(7),
};

const makeDocument = (id: string, patch: Record<string, unknown> = {}) => ({
  id,
  projectId: P1,
  parcelId: PARCEL,
  ownerId: OWNER.id,
  createdById: OWNER_USER,
  status: DocumentStatus.pending,
  title: 'Deed',
  fileName: 'deed.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 10,
  ...patch,
});
const DOCUMENTS = [
  makeDocument(DOC.ownerUpload),
  makeDocument(DOC.staffUpload, { createdById: STAFF_USER }),
  makeDocument(DOC.otherParcel, { parcelId: OTHER_PARCEL }),
  makeDocument(DOC.otherOwner, { ownerId: OTHER_OWNER.id }),
  makeDocument(DOC.uploadedByOther, { createdById: OTHER_OWNER_USER }),
];

export const ticketRow = (patch: Record<string, unknown> = {}) => ({
  id: 'ticket-1',
  projectId: P1,
  parcelId: PARCEL,
  ownerId: OWNER.id,
  subject: TicketSubject.TECHNICAL_SUPPORT,
  status: TicketStatus.OPEN,
  closedAt: null as Date | null,
  ...patch,
});

interface Staged {
  tickets: Map<string, Record<string, unknown>>;
  messages: Record<string, unknown>[];
  links: Record<string, unknown>[];
  touched: string[];
}

/**
 * The fakes of one spec. `state` is what is committed. A transaction stages its writes and commits them only when
 * its work finishes: one that throws leaves `state` as it was. Every write has to come with the transaction's
 * manager, and every command has to read the ticket under the lock: the fakes throw otherwise.
 */
export function world(options: {
  tickets?: Record<string, unknown>[];
  failOn?: 'ticket' | 'message' | 'attach';
  trackingCodeConflictOnce?: boolean;
} = {}) {
  const state = {
    tickets: new Map<string, Record<string, unknown>>((options.tickets ?? []).map((t) => [t.id as string, { ...t }])),
    messages: [] as Record<string, unknown>[],
    links: [] as Record<string, unknown>[],
    touched: [] as string[],
  };
  const log: string[] = [];
  const tx = { name: 'transaction-manager' } as unknown as EntityManager;
  let staged: Staged | null = null;
  const inTx = (manager: unknown): Staged => {
    if (manager !== tx || !staged) throw new Error('a write must use the manager of the transaction');
    return staged;
  };
  let sequence = 0;
  let shouldConflictOnTrackingCode = options.trackingCodeConflictOnce ?? false;

  const dataSource = {
    transaction: async <T>(work: (manager: EntityManager) => Promise<T>): Promise<T> => {
      log.push('begin');
      staged = { tickets: new Map(), messages: [], links: [], touched: [] };
      try {
        const result = await work(tx);
        for (const [id, ticket] of staged.tickets) state.tickets.set(id, ticket);
        state.messages.push(...staged.messages);
        state.links.push(...staged.links);
        state.touched.push(...staged.touched);
        log.push('commit');
        return result;
      } catch (error) {
        log.push('rollback');
        throw error;
      } finally {
        staged = null;
      }
    },
  } as unknown as DataSource;

  const tickets = {
    build: (data: Record<string, unknown>) => ({ id: `ticket-new-${++sequence}`, ...data }),
    save: async (entity: Record<string, unknown>, manager: unknown) => {
      const s = inTx(manager);
      if (options.failOn === 'ticket') throw new Error('database is down');
      log.push('save-ticket');
      if (shouldConflictOnTrackingCode) {
        shouldConflictOnTrackingCode = false;
        throw Object.assign(new Error('duplicate tracking code'), {
          driverError: { code: '23505', constraint: 'uq_tickets__tracking_code' },
        });
      }
      s.tickets.set(entity.id as string, { ...entity });
      return entity;
    },
    findByIdForUpdate: async (id: string, manager: unknown) => {
      inTx(manager);
      log.push('lock');
      const row = state.tickets.get(id);
      return row ? { ...row } : null;
    },
    touch: async (id: string, manager: unknown) => {
      inTx(manager).touched.push(id);
      log.push('touch');
    },
    findById: async () => {
      throw new Error('a command has to read the ticket under the lock');
    },
  };
  const messages = {
    build: (data: Record<string, unknown>) => ({ id: `message-new-${++sequence}`, ...data }),
    save: async (entity: Record<string, unknown>, manager: unknown) => {
      const s = inTx(manager);
      if (options.failOn === 'message') throw new Error('database is down');
      log.push('save-message');
      s.messages.push({ ...entity });
      return entity;
    },
    attach: async (messageId: string, documents: { id: string }[], manager: unknown) => {
      const s = inTx(manager);
      if (documents.length === 0) return []; // like the real one: no documents, no work
      if (options.failOn === 'attach') throw new Error('database is down');
      log.push('attach');
      const links = documents.map((document) => ({ messageId, documentId: document.id, document }));
      s.links.push(...links.map(({ messageId: m, documentId }) => ({ messageId: m, documentId })));
      return links;
    },
  };
  const owners = {
    findById: async (id: string) => [OWNER, OTHER_OWNER].find((o) => o.id === id) ?? null,
    findByUser: async (_project: string, userId: string) => [OWNER, OTHER_OWNER].find((o) => o.userId === userId) ?? null,
  };
  const parcels = {
    findById: async (id: string) =>
      ({ [PARCEL]: { id: PARCEL, projectId: P1 }, [OTHER_PARCEL]: { id: OTHER_PARCEL, projectId: P1 }, [FOREIGN_PARCEL]: { id: FOREIGN_PARCEL, projectId: P2 } })[id] ?? null,
  };
  const ownerships = { find: async (parcelId: string, ownerId: string) => (parcelId === PARCEL && ownerId === OWNER.id ? { parcelId, ownerId } : null) };
  const documents = { findByIds: async (ids: string[]) => DOCUMENTS.filter((d) => ids.includes(d.id)) };

  const access = new TicketAccessService(owners as never, policy);
  const attachments = new TicketAttachmentService(documents as never, policy);
  const workflow = new TicketWorkflowService(dataSource, tickets as never, access);
  return { state, log, dataSource, tickets, messages, owners, parcels, ownerships, documents, access, attachments, workflow };
}
