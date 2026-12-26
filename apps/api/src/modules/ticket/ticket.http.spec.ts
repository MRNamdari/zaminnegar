import assert from 'node:assert/strict';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { Global, Injectable, Module, ValidationPipe, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { CqrsModule } from '@nestjs/cqrs';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pool } from 'pg';
import { ExplicitNamingStrategy } from '@/database/naming/explicit-naming.strategy';
import { AbilityFactory } from '../auth/abilities/ability.factory';
import { AccessPolicyService } from '../auth/abilities/access-policy.service';
import { QueryScopeService } from '../auth/access/query-scope';
import { RecordAccessService } from '../auth/access/record-access.service';
import { ResourceAccessRegistry } from '../auth/access/resource-access';
import type { AuthenticatedRequest, Principal } from '../auth/auth.types';
import { NotAuthenticatedError } from '../auth/errors/not-authenticated.error';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { ProjectRoleName } from '../auth/permissions';
import { principal, projectRole, registry } from '../auth/testing/principal.fixture';
import { Document } from '../document/entities/document.entity';
import { DocumentModule } from '../document/document.module';
import { DocumentRepository } from '../document/repositories/document.repository';
import { ParcelOwnership } from '../parcel/entities/parcel-ownership.entity';
import { Parcel } from '../parcel/entities/parcel.entity';
import { ParcelModule } from '../parcel/parcel.module';
import { ParcelOwnershipRepository } from '../parcel/repositories/parcel-ownership.repository';
import { ParcelRepository } from '../parcel/repositories/parcel.repository';
import { databaseConfig, databaseEnabled, databaseSkipReason, makeIds, seedWorld } from './testing/database.fixture';
import { OWNER_GRANTS, STAFF_GRANTS, VIEWER_GRANTS } from './testing/ticket.fixture';
import { TicketModule } from './ticket.module';

/**
 * The HTTP API end to end: Fastify, the real `TicketModule` (controller, handlers, wiring) behind the real
 * `PermissionsGuard`, a real PostgreSQL. Only two things are stood in for: the session (the caller is named by the
 * `x-user` header) and the neighbouring `ParcelModule` and `DocumentModule`, replaced by the repositories this
 * module takes from them. See `testing/database.fixture.ts` for what the database needs.
 */
const principals = new Map<string, Principal>();

@Injectable()
class HeaderSessionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest & { headers: Record<string, string | undefined> }>();
    const user = request.headers['x-user'];
    const found = user ? principals.get(user) : undefined;
    if (!found) throw new NotAuthenticatedError();
    request.principal = found;
    return true;
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Parcel, ParcelOwnership])],
  providers: [ParcelRepository, ParcelOwnershipRepository],
  exports: [ParcelRepository, ParcelOwnershipRepository],
})
class TestParcelModule {}

@Module({ imports: [TypeOrmModule.forFeature([Document])], providers: [DocumentRepository], exports: [DocumentRepository] })
class TestDocumentModule {}

@Global()
@Module({
  providers: [
    { provide: ResourceAccessRegistry, useValue: registry() },
    AbilityFactory,
    AccessPolicyService,
    QueryScopeService,
    RecordAccessService,
    { provide: APP_GUARD, useClass: HeaderSessionGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
  exports: [ResourceAccessRegistry, AccessPolicyService, QueryScopeService, RecordAccessService],
})
class TestAuthModule {}

describe('the ticket API', { skip: !databaseEnabled && databaseSkipReason }, () => {
  let app: NestFastifyApplication;
  let pool: Pool;

  const ids = makeIds();
  const { project1, project2, ownerUser, staffUser, otherUser, parcelA, parcelB, owner1, doc } = ids;
  const viewerUser = 'b0000000-0000-4000-8000-0000000000a1';
  const strangerUser = 'b0000000-0000-4000-8000-0000000000a2';
  const as = (user: string) => ({ 'x-user': user });

  type Reply = { status: number; body: any };
  const call = async (method: 'GET' | 'POST' | 'PATCH', url: string, user: string | null, payload?: unknown): Promise<Reply> => {
    const response = await app.inject({ method, url, headers: user ? as(user) : {}, payload: payload as never });
    return { status: response.statusCode, body: response.body ? JSON.parse(response.body) : null };
  };
  const open = async (patch: Record<string, unknown> = {}): Promise<string> => {
    const created = await call('POST', '/tickets', ownerUser, {
      projectId: project1,
      parcelId: parcelA,
      subject: 'PARCEL_ISSUE',
      content: 'My parcel is missing a boundary',
      ...patch,
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    return created.body.id as string;
  };

  before(async () => {
    const pool0 = new Pool({ ...databaseConfig, max: 3 });
    await seedWorld(pool0, ids);
    await pool0.end();
    pool = new Pool({ ...databaseConfig, max: 3 });

    principals.set(
      ownerUser,
      principal([projectRole(project1, ProjectRoleName.owner, OWNER_GRANTS), projectRole(project2, ProjectRoleName.owner, OWNER_GRANTS)], ownerUser),
    );
    principals.set(otherUser, principal([projectRole(project1, ProjectRoleName.owner, OWNER_GRANTS)], otherUser));
    principals.set(staffUser, principal([projectRole(project1, 'manager', STAFF_GRANTS)], staffUser));
    principals.set(viewerUser, principal([projectRole(project1, 'viewer', VIEWER_GRANTS)], viewerUser));
    principals.set(strangerUser, principal([], strangerUser));

    const moduleRef = await Test.createTestingModule({
      imports: [
        CqrsModule.forRoot(),
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: databaseConfig.host,
          port: databaseConfig.port,
          username: databaseConfig.user,
          password: databaseConfig.password,
          database: databaseConfig.database,
          uuidExtension: 'pgcrypto',
          namingStrategy: new ExplicitNamingStrategy(),
          synchronize: false,
          entities: [join(__dirname, '..', '*', 'entities', '*.entity.{ts,js}')],
        }),
        TestAuthModule,
        TicketModule,
      ],
    })
      .overrideModule(ParcelModule)
      .useModule(TestParcelModule)
      .overrideModule(DocumentModule)
      .useModule(TestDocumentModule)
      .compile();

    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  after(async () => {
    await app?.close();
    await pool?.end();
  });

  describe('the OpenAPI document', () => {
    it('describes all eight routes and nothing internal', () => {
      const document = SwaggerModule.createDocument(app, new DocumentBuilder().build());
      const operations = Object.entries(document.paths)
        .filter(([path]) => path.startsWith('/tickets'))
        .flatMap(([path, item]) => Object.keys(item as object).map((method) => `${method.toUpperCase()} ${path}`))
        .sort();
      assert.deepEqual(
        operations,
        [
          'GET /tickets',
          'GET /tickets/subjects',
          'GET /tickets/{id}',
          'GET /tickets/{id}/messages',
          'PATCH /tickets/{id}/status',
          'POST /tickets',
          'POST /tickets/{id}/close',
          'POST /tickets/{id}/messages',
        ].sort(),
      );
      const schemas = JSON.stringify(document.components?.schemas ?? {});
      for (const name of [
        'CreateTicketDto',
        'SendTicketMessageDto',
        'ChangeTicketStatusDto',
        'TicketResponseDto',
        'CreateTicketResponseDto',
        'TicketMessageResponseDto',
        'TicketAttachmentResponseDto',
      ]) {
        assert.ok(schemas.includes(`"${name}"`), `${name} is documented`);
      }
      for (const secret of ['fileRemotePath', 'contentSha256', 'nationalId']) assert.equal(schemas.includes(secret), false, secret);
      const create = (document.components?.schemas?.CreateTicketDto ?? {}) as { properties?: Record<string, unknown> };
      assert.deepEqual(
        Object.keys(create.properties ?? {}).sort(),
        ['content', 'documentIds', 'parcelId', 'projectId', 'subject'],
        'the owner is not a field of the request',
      );
    });
  });

  describe('GET /tickets/subjects', () => {
    it('lists the fixed subjects for anybody signed in, and nobody else', async () => {
      const reply = await call('GET', '/tickets/subjects', viewerUser);
      assert.equal(reply.status, 200);
      assert.deepEqual(
        reply.body.map((s: { value: string }) => s.value),
        ['TECHNICAL_SUPPORT', 'PARCEL_ISSUE', 'DOCUMENT_ISSUE', 'OTHER'],
      );
      assert.ok(reply.body.every((s: { label: string }) => s.label.length > 0));
      assert.equal((await call('GET', '/tickets/subjects', null)).status, 401);
    });
  });

  describe('POST /tickets', () => {
    it("opens a ticket for the caller's own share and answers with it and its first message", async () => {
      const reply = await call('POST', '/tickets', ownerUser, {
        projectId: project1,
        parcelId: parcelA,
        subject: 'DOCUMENT_ISSUE',
        content: '  My deed is not accepted  ',
        documentIds: [doc.ownerUpload],
        // none of these is the client's to say; they are dropped, not obeyed
        ownerId: ids.owner2,
        senderId: otherUser,
        status: 'CLOSED',
      });
      assert.equal(reply.status, 201, JSON.stringify(reply.body));
      const t = reply.body;
      assert.deepEqual(
        [t.projectId, t.parcelId, t.ownerId, t.subject, t.status, t.closedAt, t.messageCount],
        [project1, parcelA, owner1, 'DOCUMENT_ISSUE', 'OPEN', null, 1],
      );
      assert.ok(t.parcelName && t.ownerName && t.projectName);
      assert.deepEqual([t.firstMessage.content, t.firstMessage.senderId, t.firstMessage.fromOwner], ['My deed is not accepted', ownerUser, true]);
      assert.deepEqual(
        t.firstMessage.attachments.map((a: { documentId: string }) => a.documentId),
        [doc.ownerUpload],
      );
    });

    it('is for owners: staff, viewers and strangers cannot open tickets', async () => {
      const body = { projectId: project1, parcelId: parcelA, subject: 'OTHER', content: 'hello' };
      assert.equal((await call('POST', '/tickets', staffUser, body)).status, 403);
      assert.equal((await call('POST', '/tickets', viewerUser, body)).status, 403);
      assert.equal((await call('POST', '/tickets', strangerUser, body)).status, 404, 'a stranger is told the project does not exist');
      assert.equal((await call('POST', '/tickets', null, body)).status, 401);
    });

    it('refuses a parcel of another project, one the owner holds no share in, and a project the owner is not in', async () => {
      const body = { projectId: project1, parcelId: parcelA, subject: 'OTHER', content: 'hello' };
      assert.equal((await call('POST', '/tickets', ownerUser, { ...body, projectId: project2 })).status, 422);
      assert.equal((await call('POST', '/tickets', ownerUser, { ...body, parcelId: parcelB })).status, 404);
      assert.equal((await call('POST', '/tickets', otherUser, { ...body, projectId: project2 })).status, 404);
    });

    it('validates the request', async () => {
      const good = { projectId: project1, parcelId: parcelA, subject: 'OTHER', content: 'hello' };
      const bad: Record<string, unknown>[] = [
        { subject: 'BILLING' },
        { subject: undefined },
        { content: '' },
        { content: '   \n\t ' },
        { content: undefined },
        { content: 'x'.repeat(5001) },
        { projectId: 'nope' },
        { parcelId: undefined },
        { documentIds: 'a-string' },
        { documentIds: ['not-a-uuid'] },
        { documentIds: [doc.ownerUpload, doc.ownerUpload] },
        { documentIds: Array.from({ length: 11 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`) },
      ];
      for (const patch of bad) {
        const reply = await call('POST', '/tickets', ownerUser, { ...good, ...patch });
        assert.equal(reply.status, 400, `${JSON.stringify(patch)} -> ${reply.status} ${JSON.stringify(reply.body)}`);
      }
    });

    it('answers 422 for what only the commands can tell: invisible-only text and documents that cannot be attached', async () => {
      const good = { projectId: project1, parcelId: parcelA, subject: 'OTHER' };
      const hidden = await call('POST', '/tickets', ownerUser, { ...good, content: '\u200B\u200B' });
      assert.deepEqual([hidden.status, hidden.body.code], [422, 'TICKET_MESSAGE_EMPTY']);
      const refused = await call('POST', '/tickets', ownerUser, { ...good, content: 'hi', documentIds: [doc.staffUpload, doc.otherParcel] });
      assert.deepEqual([refused.status, refused.body.code], [422, 'TICKET_DOCUMENT_NOT_ATTACHABLE']);
      assert.deepEqual(refused.body.documentIds, [doc.staffUpload, doc.otherParcel]);
    });
  });

  describe('reading tickets', () => {
    let ticketId: string;
    before(async () => {
      ticketId = await open();
      await open();
      await open();
    });

    it('shows a ticket to its owner and to staff who may read tickets, and to nobody else', async () => {
      for (const user of [ownerUser, staffUser, viewerUser]) {
        const reply = await call('GET', `/tickets/${ticketId}`, user);
        assert.equal(reply.status, 200, user);
        assert.equal(reply.body.id, ticketId);
        assert.equal(reply.body.messageCount, 1);
        assert.equal('messages' in reply.body, false, 'no conversation in a ticket');
      }
      for (const user of [otherUser, strangerUser]) assert.equal((await call('GET', `/tickets/${ticketId}`, user)).status, 404, user);
      assert.equal((await call('GET', `/tickets/${ticketId}`, null)).status, 401);
    });

    it('answers 404 for a ticket that does not exist and for an id that is not one (the guard decides before the pipes)', async () => {
      assert.equal((await call('GET', '/tickets/11111111-1111-4111-8111-111111111111', ownerUser)).status, 404);
      assert.equal((await call('GET', '/tickets/not-a-uuid', ownerUser)).status, 404);
      assert.equal((await call('GET', '/tickets/not-a-uuid/messages', ownerUser)).status, 404);
    });

    it('lists tickets by who may read them, with pages and filters', async () => {
      const mine = await call('GET', '/tickets?mine=true&limit=2', ownerUser);
      assert.equal(mine.status, 200);
      assert.deepEqual(Object.keys(mine.body).sort(), ['items', 'limit', 'page', 'total']);
      assert.equal(mine.body.items.length, 2);
      assert.ok(mine.body.total >= 3);
      const times = mine.body.items.map((t: { createdAt: string }) => Date.parse(t.createdAt));
      assert.deepEqual(
        times,
        [...times].sort((a: number, b: number) => b - a),
      );

      const staffs = await call('GET', `/tickets?projectId=${project1}&status=OPEN&subject=PARCEL_ISSUE`, staffUser);
      assert.equal(staffs.status, 200);
      assert.ok(staffs.body.items.some((t: { id: string }) => t.id === ticketId));
      assert.ok(staffs.body.items.every((t: { status: string; subject: string }) => t.status === 'OPEN' && t.subject === 'PARCEL_ISSUE'));

      assert.equal((await call('GET', '/tickets?mine=true', staffUser)).body.total, 0, 'staff have opened none');
      const others = await call('GET', '/tickets', otherUser);
      assert.equal(
        others.body.items.some((t: { id: string }) => t.id === ticketId),
        false,
        'another owner never sees it',
      );
      const nobody = await call('GET', '/tickets', strangerUser);
      assert.deepEqual(
        [nobody.status, nobody.body.total, nobody.body.items],
        [200, 0, []],
        "a caller with no access gets an empty list, never somebody's tickets",
      );
    });

    it('validates the list parameters', async () => {
      for (const query of ['limit=101', 'limit=0', 'page=0', 'status=NOPE', 'subject=NOPE', 'projectId=x', 'mine=maybe']) {
        assert.equal((await call('GET', `/tickets?${query}`, ownerUser)).status, 400, query);
      }
      assert.equal((await call('GET', `/tickets?projectId=${project2}`, staffUser)).status, 404, 'a project the caller is not in does not exist');
    });
  });

  describe('messages', () => {
    let ticketId: string;
    before(async () => {
      ticketId = await open();
    });

    it('are written by the owner and by staff, and read back in order with who wrote them', async () => {
      const fromOwner = await call('POST', `/tickets/${ticketId}/messages`, ownerUser, {
        content: ' one more detail ',
        documentIds: [doc.ownerUpload],
      });
      assert.equal(fromOwner.status, 201, JSON.stringify(fromOwner.body));
      assert.deepEqual([fromOwner.body.content, fromOwner.body.fromOwner, fromOwner.body.senderId], ['one more detail', true, ownerUser]);
      const fromStaff = await call('POST', `/tickets/${ticketId}/messages`, staffUser, { content: 'we are on it', documentIds: [doc.staffUpload] });
      assert.equal(fromStaff.status, 201, JSON.stringify(fromStaff.body));
      assert.deepEqual([fromStaff.body.fromOwner, fromStaff.body.senderId], [false, staffUser]);

      const page = await call('GET', `/tickets/${ticketId}/messages`, viewerUser);
      assert.equal(page.status, 200);
      assert.equal(page.body.total, 3);
      assert.deepEqual(
        page.body.items.map((m: { content: string }) => m.content),
        ['My parcel is missing a boundary', 'one more detail', 'we are on it'],
      );
      assert.deepEqual(
        page.body.items.map((m: { fromOwner: boolean }) => m.fromOwner),
        [true, true, false],
      );

      const second = await call('GET', `/tickets/${ticketId}/messages?page=2&limit=2`, ownerUser);
      assert.deepEqual([second.body.items.length, second.body.page, second.body.limit, second.body.total], [1, 2, 2, 3]);
    });

    it("show a document's metadata and nothing internal", async () => {
      const page = await call('GET', `/tickets/${ticketId}/messages`, staffUser);
      const attachment = page.body.items.find((m: { attachments: unknown[] }) => m.attachments.length > 0).attachments[0];
      assert.deepEqual(Object.keys(attachment).sort(), ['documentId', 'fileName', 'mimeType', 'sizeBytes', 'status', 'title']);
      const text = JSON.stringify(page.body);
      for (const secret of ['fileRemotePath', 'contentSha256', '/files/', 'createdById', 'nationalId'])
        assert.equal(text.includes(secret), false, secret);
    });

    it('are refused to a viewer who may only read, and hidden from another owner and from strangers', async () => {
      const body = { content: 'hello' };
      assert.equal((await call('POST', `/tickets/${ticketId}/messages`, viewerUser, body)).status, 403);
      assert.equal((await call('POST', `/tickets/${ticketId}/messages`, otherUser, body)).status, 404);
      assert.equal((await call('POST', `/tickets/${ticketId}/messages`, strangerUser, body)).status, 404);
      assert.equal((await call('GET', `/tickets/${ticketId}/messages`, otherUser)).status, 404);
      assert.equal((await call('POST', `/tickets/${ticketId}/messages`, null, body)).status, 401);
    });

    it('validate the text and the documents, and refuse a document somebody else uploaded', async () => {
      for (const patch of [{ content: '' }, { content: '  ' }, { content: undefined }, { documentIds: ['x'] }]) {
        assert.equal(
          (await call('POST', `/tickets/${ticketId}/messages`, ownerUser, { content: 'ok', ...patch })).status,
          400,
          JSON.stringify(patch),
        );
      }
      const refused = await call('POST', `/tickets/${ticketId}/messages`, staffUser, { content: 'ok', documentIds: [doc.ownerUpload] });
      assert.deepEqual([refused.status, refused.body.code], [422, 'TICKET_DOCUMENT_NOT_ATTACHABLE']);
    });
  });

  describe('status and closing', () => {
    it('are for staff, move along the allowed transitions, and report what happened', async () => {
      const ticketId = await open();
      assert.equal((await call('PATCH', `/tickets/${ticketId}/status`, ownerUser, { status: 'IN_PROGRESS' })).status, 403);
      assert.equal((await call('PATCH', `/tickets/${ticketId}/status`, viewerUser, { status: 'IN_PROGRESS' })).status, 403);
      assert.equal((await call('PATCH', `/tickets/${ticketId}/status`, otherUser, { status: 'IN_PROGRESS' })).status, 404);

      const moved = await call('PATCH', `/tickets/${ticketId}/status`, staffUser, { status: 'IN_PROGRESS' });
      assert.deepEqual([moved.status, moved.body.status, moved.body.closedAt], [200, 'IN_PROGRESS', null]);
      const waiting = await call('PATCH', `/tickets/${ticketId}/status`, staffUser, { status: 'WAITING_FOR_OWNER' });
      assert.equal(waiting.body.status, 'WAITING_FOR_OWNER');
      assert.equal(
        (await call('POST', `/tickets/${ticketId}/messages`, ownerUser, { content: 'here is my answer' })).status,
        201,
        'the owner answers while the ticket waits for them',
      );

      const back = await call('PATCH', `/tickets/${ticketId}/status`, staffUser, { status: 'OPEN' });
      assert.deepEqual([back.status, back.body.code], [409, 'INVALID_TICKET_TRANSITION']);
      const same = await call('PATCH', `/tickets/${ticketId}/status`, staffUser, { status: 'WAITING_FOR_OWNER' });
      assert.deepEqual([same.status, same.body.code], [409, 'INVALID_TICKET_TRANSITION']);
      assert.equal((await call('PATCH', `/tickets/${ticketId}/status`, staffUser, { status: 'NOPE' })).status, 400);
      assert.equal((await call('PATCH', `/tickets/${ticketId}/status`, staffUser, {})).status, 400);
    });

    it('close a ticket for good', async () => {
      const ticketId = await open();
      assert.equal((await call('POST', `/tickets/${ticketId}/close`, ownerUser)).status, 403);
      assert.equal((await call('POST', `/tickets/${ticketId}/close`, viewerUser)).status, 403);
      assert.equal((await call('POST', `/tickets/${ticketId}/close`, strangerUser)).status, 404);

      const closed = await call('POST', `/tickets/${ticketId}/close`, staffUser);
      assert.deepEqual([closed.status, closed.body.status], [200, 'CLOSED']);
      assert.ok(Date.parse(closed.body.closedAt) > 0);

      const again = await call('POST', `/tickets/${ticketId}/close`, staffUser);
      assert.deepEqual([again.status, again.body.code], [409, 'TICKET_CLOSED']);
      for (const user of [ownerUser, staffUser]) {
        const message = await call('POST', `/tickets/${ticketId}/messages`, user, { content: 'one more thing' });
        assert.deepEqual([message.status, message.body.code], [409, 'TICKET_CLOSED']);
      }
      assert.equal((await call('PATCH', `/tickets/${ticketId}/status`, staffUser, { status: 'OPEN' })).body.code, 'TICKET_CLOSED');
      const read = await call('GET', `/tickets/${ticketId}`, ownerUser);
      assert.deepEqual([read.status, read.body.status], [200, 'CLOSED']);
      assert.equal((await call('GET', `/tickets/${ticketId}/messages`, ownerUser)).body.total, 1, 'the conversation stays readable');
      assert.equal(await pool.query(`SELECT count(*)::int AS n FROM ticket_messages WHERE ticket_id = $1`, [ticketId]).then((r) => r.rows[0].n), 1);
    });

    it('can close straight through the status route too, and sets closedAt', async () => {
      const ticketId = await open();
      const reply = await call('PATCH', `/tickets/${ticketId}/status`, staffUser, { status: 'CLOSED' });
      assert.deepEqual([reply.status, reply.body.status], [200, 'CLOSED']);
      assert.ok(reply.body.closedAt);
    });
  });
});
