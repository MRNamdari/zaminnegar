import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import { TicketSubject } from '@/common/enums/ticket-subject.enum';
import { ProjectMismatchError } from '@/common/errors/project-mismatch.error';
import { PermissionDeniedError } from '../../auth/errors/permission-denied.error';
import { ProjectNotFoundError } from '../../project/errors/project-not-found.error';
import { OwnershipNotFoundError } from '../../parcel/errors/ownership-not-found.error';
import { ParcelNotFoundError } from '../../parcel/errors/parcel-not-found.error';
import { InvalidTicketSubjectError, TicketDocumentNotAttachableError, TicketMessageEmptyError } from '../errors';
import { DOC, FOREIGN_PARCEL, OTHER_PARCEL, OWNER, OWNER_USER, P1, PARCEL, ownerPrincipal, policy, staff, stranger, world } from '../testing/ticket.fixture';
import { CreateTicketCommand, type CreateTicketInput } from './create-ticket.command';
import { CreateTicketHandler } from './create-ticket.handler';

const input = (patch: Partial<CreateTicketInput> = {}): CreateTicketInput => ({
  projectId: P1,
  parcelId: PARCEL,
  subject: TicketSubject.TECHNICAL_SUPPORT,
  title: 'where are my parcels?',
  content: '  The map does not show my parcel  ',
  documentIds: [],
  ...patch,
});

const handler = (w: ReturnType<typeof world>) =>
  new CreateTicketHandler(w.dataSource, w.tickets as never, w.messages as never, w.parcels as never, w.ownerships as never, w.owners as never, w.attachments, policy);

const nothingCommitted = (w: ReturnType<typeof world>) => {
  assert.equal(w.state.tickets.size, 0);
  assert.equal(w.state.messages.length, 0);
  assert.equal(w.state.links.length, 0);
};

describe('CreateTicketHandler', () => {
  it('opens an OPEN ticket for the caller\'s own share, with the request as its first message', async () => {
    const w = world();
    const ticket = await handler(w).execute(new CreateTicketCommand(ownerPrincipal, input()));

    assert.equal(ticket.status, TicketStatus.OPEN);
    assert.equal(ticket.closedAt, null);
    assert.match(ticket.trackingCode, /^\d{8}$/);
    assert.deepEqual([ticket.projectId, ticket.parcelId, ticket.ownerId, ticket.subject], [P1, PARCEL, OWNER.id, TicketSubject.TECHNICAL_SUPPORT]);
    assert.equal(ticket.messages?.length, 1);
    assert.equal(ticket.messages?.[0].content, 'The map does not show my parcel');
    assert.equal(ticket.messages?.[0].senderId, OWNER_USER);
    assert.equal(ticket.messages?.[0].fromOwner, true);
    assert.equal(w.state.tickets.size, 1);
    assert.equal(w.state.messages.length, 1);
    assert.deepEqual(w.log, ['begin', 'save-ticket', 'save-message', 'commit']);
  });

  it('retries the whole create transaction when another ticket already has the generated code', async () => {
    const w = world({ trackingCodeConflictOnce: true });
    const ticket = await handler(w).execute(new CreateTicketCommand(ownerPrincipal, input()));

    assert.match(ticket.trackingCode, /^\d{8}$/);
    assert.equal(w.state.tickets.size, 1);
    assert.equal(w.state.messages.length, 1);
    assert.deepEqual(w.log, ['begin', 'save-ticket', 'rollback', 'begin', 'save-ticket', 'save-message', 'commit']);
  });

  it('takes the owner and the sender from the caller, whatever the request says', async () => {
    const w = world();
    const forged = input({ ...({ ownerId: 'owner-2', senderId: 'user-3', createdById: 'user-3', status: TicketStatus.CLOSED } as object) });
    const ticket = await handler(w).execute(new CreateTicketCommand(ownerPrincipal, forged));
    assert.equal(ticket.ownerId, OWNER.id);
    assert.equal(ticket.status, TicketStatus.OPEN);
    assert.equal(ticket.messages?.[0].senderId, OWNER_USER);
  });

  it('links the owner\'s documents to the first message, each once', async () => {
    const w = world();
    const ticket = await handler(w).execute(new CreateTicketCommand(ownerPrincipal, input({ documentIds: [DOC.ownerUpload, DOC.ownerUpload] })));
    assert.deepEqual(ticket.messages?.[0].attachments?.map((a) => a.documentId), [DOC.ownerUpload]);
    assert.equal(w.state.links.length, 1);
    assert.deepEqual(w.log, ['begin', 'save-ticket', 'save-message', 'attach', 'commit']);
  });

  it('is refused to staff, who do not open tickets, and to a stranger, who is told the project does not exist', async () => {
    for (const [caller, error] of [[staff, PermissionDeniedError], [stranger, ProjectNotFoundError]] as const) {
      const w = world();
      await assert.rejects(handler(w).execute(new CreateTicketCommand(caller, input())), error);
      assert.deepEqual(w.log, []);
      nothingCommitted(w);
    }
  });

  it('refuses a parcel that does not exist, one of another project, and one the owner holds no share in', async () => {
    const cases: [string, new (...args: never[]) => Error][] = [
      ['parcel-missing', ParcelNotFoundError],
      [FOREIGN_PARCEL, ProjectMismatchError],
      [OTHER_PARCEL, OwnershipNotFoundError],
    ];
    for (const [parcelId, error] of cases) {
      const w = world();
      await assert.rejects(handler(w).execute(new CreateTicketCommand(ownerPrincipal, input({ parcelId }))), error);
      nothingCommitted(w);
    }
  });

  it('refuses a subject that is not one of the fixed ones', async () => {
    const w = world();
    await assert.rejects(handler(w).execute(new CreateTicketCommand(ownerPrincipal, input({ subject: 'BILLING' as TicketSubject }))), InvalidTicketSubjectError);
    nothingCommitted(w);
  });

  it('refuses an empty or whitespace-only request', async () => {
    for (const content of ['', '   ', '\n\t ', '\u200B\u200B']) {
      const w = world();
      await assert.rejects(handler(w).execute(new CreateTicketCommand(ownerPrincipal, input({ content }))), TicketMessageEmptyError);
      assert.deepEqual(w.log, []);
    }
  });

  it('refuses documents that are not the caller\'s own, for this parcel and owner, and says which', async () => {
    const refused = [DOC.staffUpload, DOC.otherParcel, DOC.otherOwner, DOC.uploadedByOther, DOC.deleted, DOC.unknown, 'not-a-uuid'];
    for (const id of refused) {
      const w = world();
      await assert.rejects(
        handler(w).execute(new CreateTicketCommand(ownerPrincipal, input({ documentIds: [DOC.ownerUpload, id] }))),
        (error: unknown) => error instanceof TicketDocumentNotAttachableError && JSON.stringify(error.documentIds) === JSON.stringify([id]),
        `document ${id} must be refused`,
      );
      nothingCommitted(w);
    }
  });

  it('commits nothing when the first message, or its attachments, cannot be saved', async () => {
    for (const failOn of ['message', 'attach'] as const) {
      const w = world({ failOn });
      await assert.rejects(handler(w).execute(new CreateTicketCommand(ownerPrincipal, input({ documentIds: [DOC.ownerUpload] }))), /database is down/);
      nothingCommitted(w);
      assert.equal(w.log.at(-1), 'rollback');
    }
  });
});
