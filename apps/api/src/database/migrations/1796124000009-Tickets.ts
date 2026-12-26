import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Tickets: support requests an owner opens about one parcel they hold a share in, and the conversation on them.
 *
 *   - `tickets`: (parcel_id, owner_id) is a foreign key to `parcel_ownerships`, `ON DELETE RESTRICT`, like documents; so
 *     removing a share, owner, parcel or project that has ever had a ticket is refused (the database filter answers
 *     409 STILL_REFERENCED). `owner_id` is the owner record, not the account. Tickets are never deleted.
 *   - `ticket_messages`: the conversation. The first message is the owner's request: tickets have no description.
 *     Append-only, and not accepted once the ticket is closed.
 *   - `ticket_message_documents`: links a message to an existing `documents` row (nothing is stored twice).
 *
 * Invariants the database keeps itself (the application checks them first, to answer properly):
 *   - `tickets_guard`: a ticket starts OPEN in the project of its parcel; its project, parcel, owner and subject never
 *     change; its status only follows the transitions below; a CLOSED ticket never changes again. `closed_at` is set
 *     exactly when the status is CLOSED (`ck_tickets__closed_at_iff_closed`).
 *       OPEN -> IN_PROGRESS | WAITING_FOR_OWNER | RESOLVED | CLOSED       IN_PROGRESS -> WAITING_FOR_OWNER | RESOLVED | CLOSED
 *       WAITING_FOR_OWNER -> IN_PROGRESS | RESOLVED | CLOSED              RESOLVED -> CLOSED
 *   - `ticket_messages_guard`: no message is edited or deleted, and none is inserted into a CLOSED ticket. It locks the
 *     ticket row (`FOR SHARE`), so closing a ticket and writing to it cannot both succeed.
 *   - `ticket_message_documents_guard`: an attached document is not deleted, belongs to the ticket's project, parcel and
 *     owner, and was uploaded (`created_by`) by the sender of the message. Links are never edited or removed.
 *   - Creator (`created_by`) and the audit log are attached like on the other tables. The text of a message is
 *     `[redacted]` in the log: the log says that and by whom a message was written, not what it said.
 *   - Permissions: `ticket:create` only as `own` (owners; staff do not open tickets), `ticket:read` and `ticket:update`
 *     (reply; also change the status and close, which only a caller that is not the ticket's owner may do) on all three
 *     targets. Grants of the predefined roles are below: adjust them to taste.
 */
const SUBJECTS = ['TECHNICAL_SUPPORT', 'PARCEL_ISSUE', 'DOCUMENT_ISSUE', 'OTHER'];
const STATUSES = ['OPEN', 'IN_PROGRESS', 'WAITING_FOR_OWNER', 'RESOLVED', 'CLOSED'];

/** [action, target, description, project_assignable]: `any` is for system roles only. */
const CATALOG: ReadonlyArray<readonly [string, string, string, boolean]> = [
  ['create', 'own', 'ایجاد تیکت برای قطعه‌ای که کاربر در آن سهم دارد', true],
  ['read', 'own', 'مشاهده تیکت‌های خود کاربر', true],
  ['read', 'others', 'مشاهده تیکت‌های دیگر مالکان', true],
  ['read', 'any', 'مشاهده همهٔ تیکت‌ها', false],
  ['update', 'own', 'پاسخ به تیکت‌های خود کاربر', true],
  ['update', 'others', 'پاسخ به تیکت‌های دیگر مالکان، تغییر وضعیت و بستن آن‌ها', true],
  ['update', 'any', 'پاسخ به همهٔ تیکت‌ها، تغییر وضعیت و بستن آن‌ها', false],
];

type Grant = readonly [role: string, scope: 'project' | 'system', target: string, actions: readonly string[]];

/** Predefined roles and what they may do with tickets. The `owner` role is the owner of land (see OwnerRole). */
const GRANTS: readonly Grant[] = [
  ['owner', 'project', 'own', ['create', 'read', 'update']],
  ['project-owner', 'project', 'others', ['read', 'update']],
  ['manager', 'project', 'others', ['read', 'update']],
  ['editor', 'project', 'others', ['read', 'update']],
  ['viewer', 'project', 'others', ['read']],
  ['superadmin', 'system', 'any', ['read', 'update']],
];

const raise = (message: string, detail: string): string =>
  `RAISE EXCEPTION '${message}' USING ERRCODE = 'check_violation', DETAIL = '${detail}'`;

export class Tickets1796124000009 implements MigrationInterface {
  name = 'Tickets1796124000009';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TYPE "public"."ticket_subject" AS ENUM(${SUBJECTS.map((s) => `'${s}'`).join(', ')})`);
    await q.query(`CREATE TYPE "public"."ticket_status" AS ENUM(${STATUSES.map((s) => `'${s}'`).join(', ')})`);

    // ---- tickets ----------------------------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "tickets" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_by" uuid,
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "parcel_id" uuid NOT NULL,
        "owner_id" uuid NOT NULL,
        "subject" "public"."ticket_subject" NOT NULL,
        "title" character varying NOT NULL,
        "status" "public"."ticket_status" NOT NULL DEFAULT 'OPEN',
        "closed_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "ck_tickets__closed_at_iff_closed" CHECK (("status" = 'CLOSED') = ("closed_at" IS NOT NULL)),
        CONSTRAINT "pk_tickets" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_tickets__owner_id_created_at" ON "tickets" ("owner_id", "created_at")`);
    await q.query(`CREATE INDEX "ix_tickets__status_updated_at" ON "tickets" ("status", "updated_at")`);
    await q.query(`CREATE INDEX "ix_tickets__project_id_parcel_id" ON "tickets" ("project_id", "parcel_id")`);
    await q.query(`CREATE INDEX "ix_tickets__created_by" ON "tickets" ("created_by")`);
    await q.query(`
      ALTER TABLE "tickets" ADD CONSTRAINT "fk_tickets__project_id__projects"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "tickets" ADD CONSTRAINT "fk_tickets__parcel_id_owner_id__parcel_ownerships"
      FOREIGN KEY ("parcel_id", "owner_id") REFERENCES "parcel_ownerships"("parcel_id", "owner_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "tickets" ADD CONSTRAINT "fk_created_by__users"
      FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);

    // ---- ticket_messages --------------------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "ticket_messages" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_by" uuid,
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "ticket_id" uuid NOT NULL,
        "sender_id" uuid NOT NULL,
        "content" text NOT NULL,
        CONSTRAINT "ck_ticket_messages__content_not_blank" CHECK ("content" ~ '\\S'),
        CONSTRAINT "pk_ticket_messages" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_ticket_messages__ticket_id_created_at" ON "ticket_messages" ("ticket_id", "created_at")`);
    await q.query(`CREATE INDEX "ix_ticket_messages__created_by" ON "ticket_messages" ("created_by")`);
    await q.query(`
      ALTER TABLE "ticket_messages" ADD CONSTRAINT "fk_ticket_messages__ticket_id__tickets"
      FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "ticket_messages" ADD CONSTRAINT "fk_ticket_messages__sender_id__users"
      FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "ticket_messages" ADD CONSTRAINT "fk_created_by__users"
      FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);

    // ---- ticket_message_documents -----------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "ticket_message_documents" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "message_id" uuid NOT NULL,
        "document_id" uuid NOT NULL,
        CONSTRAINT "uq_ticket_message_documents__message_id_document_id" UNIQUE ("message_id", "document_id"),
        CONSTRAINT "pk_ticket_message_documents" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_ticket_message_documents__document_id" ON "ticket_message_documents" ("document_id")`);
    await q.query(`
      ALTER TABLE "ticket_message_documents" ADD CONSTRAINT "fk_ticket_message_documents__message_id__ticket_messages"
      FOREIGN KEY ("message_id") REFERENCES "ticket_messages"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "ticket_message_documents" ADD CONSTRAINT "fk_ticket_message_documents__document_id__documents"
      FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);

    // ---- invariants -------------------------------------------------------------------------------------------------
    await q.query(`
      CREATE FUNCTION tickets_guard() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE v_project uuid;
      BEGIN
        IF TG_OP = 'DELETE' THEN
          ${raise('tickets are never deleted', 'TICKET_NOT_DELETABLE')};
        END IF;
        IF TG_OP = 'INSERT' THEN
          IF NEW.status <> 'OPEN' THEN
            ${raise('a ticket starts OPEN', 'TICKET_MUST_START_OPEN')};
          END IF;
          SELECT project_id INTO v_project FROM parcels WHERE id = NEW.parcel_id;
          IF v_project IS DISTINCT FROM NEW.project_id THEN
            RAISE EXCEPTION 'ticket % does not belong to the project of its parcel', NEW.id
              USING ERRCODE = 'check_violation', DETAIL = 'PROJECT_MISMATCH';
          END IF;
          RETURN NEW;
        END IF;
        IF OLD.status = 'CLOSED' THEN
          RAISE EXCEPTION 'ticket % is closed and cannot change', OLD.id
            USING ERRCODE = 'check_violation', DETAIL = 'TICKET_CLOSED';
        END IF;
        IF NEW.project_id <> OLD.project_id OR NEW.parcel_id <> OLD.parcel_id OR NEW.owner_id <> OLD.owner_id
           OR NEW.subject <> OLD.subject THEN
          RAISE EXCEPTION 'the project, share and subject of ticket % cannot change', OLD.id
            USING ERRCODE = 'check_violation', DETAIL = 'TICKET_IMMUTABLE';
        END IF;
        IF NEW.status <> OLD.status AND NOT (
             (OLD.status = 'OPEN' AND NEW.status IN ('IN_PROGRESS', 'WAITING_FOR_OWNER', 'RESOLVED', 'CLOSED'))
          OR (OLD.status = 'IN_PROGRESS' AND NEW.status IN ('WAITING_FOR_OWNER', 'RESOLVED', 'CLOSED'))
          OR (OLD.status = 'WAITING_FOR_OWNER' AND NEW.status IN ('IN_PROGRESS', 'RESOLVED', 'CLOSED'))
          OR (OLD.status = 'RESOLVED' AND NEW.status = 'CLOSED')) THEN
          RAISE EXCEPTION 'a ticket that is % cannot become %', OLD.status, NEW.status
            USING ERRCODE = 'check_violation', DETAIL = 'INVALID_TICKET_TRANSITION';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_tickets_guard BEFORE INSERT OR UPDATE OR DELETE ON tickets
      FOR EACH ROW EXECUTE FUNCTION tickets_guard()`);

    await q.query(`
      CREATE FUNCTION ticket_messages_guard() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE v_status ticket_status;
      BEGIN
        IF TG_OP <> 'INSERT' THEN
          ${raise('ticket messages are never edited or deleted', 'TICKET_MESSAGE_IMMUTABLE')};
        END IF;
        SELECT status INTO v_status FROM tickets WHERE id = NEW.ticket_id FOR SHARE;
        IF v_status = 'CLOSED' THEN
          RAISE EXCEPTION 'ticket % is closed and takes no messages', NEW.ticket_id
            USING ERRCODE = 'check_violation', DETAIL = 'TICKET_CLOSED';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_ticket_messages_guard BEFORE INSERT OR UPDATE OR DELETE ON ticket_messages
      FOR EACH ROW EXECUTE FUNCTION ticket_messages_guard()`);

    await q.query(`
      CREATE FUNCTION ticket_message_documents_guard() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE
        v_sender uuid; v_project uuid; v_parcel uuid; v_owner uuid;
        d_project uuid; d_parcel uuid; d_owner uuid; d_creator uuid; d_deleted timestamptz;
      BEGIN
        IF TG_OP <> 'INSERT' THEN
          ${raise('the documents of a ticket message are never changed', 'TICKET_ATTACHMENT_IMMUTABLE')};
        END IF;
        SELECT m.sender_id, t.project_id, t.parcel_id, t.owner_id INTO v_sender, v_project, v_parcel, v_owner
          FROM ticket_messages m JOIN tickets t ON t.id = m.ticket_id WHERE m.id = NEW.message_id;
        IF NOT FOUND THEN RETURN NEW; END IF; -- the foreign key answers
        SELECT project_id, parcel_id, owner_id, created_by, deleted_at INTO d_project, d_parcel, d_owner, d_creator, d_deleted
          FROM documents WHERE id = NEW.document_id FOR SHARE;
        IF NOT FOUND THEN RETURN NEW; END IF; -- the foreign key answers
        IF d_deleted IS NOT NULL THEN
          RAISE EXCEPTION 'document % was deleted', NEW.document_id
            USING ERRCODE = 'check_violation', DETAIL = 'TICKET_DOCUMENT_DELETED';
        END IF;
        IF ROW(d_project, d_parcel, d_owner) IS DISTINCT FROM ROW(v_project, v_parcel, v_owner) THEN
          RAISE EXCEPTION 'document % does not belong to the project, parcel and owner of the ticket', NEW.document_id
            USING ERRCODE = 'check_violation', DETAIL = 'TICKET_DOCUMENT_MISMATCH';
        END IF;
        IF d_creator IS DISTINCT FROM v_sender THEN
          RAISE EXCEPTION 'document % was not uploaded by the sender of the message', NEW.document_id
            USING ERRCODE = 'check_violation', DETAIL = 'TICKET_DOCUMENT_UPLOADER_MISMATCH';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_ticket_message_documents_guard BEFORE INSERT OR UPDATE OR DELETE ON ticket_message_documents
      FOR EACH ROW EXECUTE FUNCTION ticket_message_documents_guard()`);

    await q.query(`SELECT app_created_by_attach('tickets')`);
    await q.query(`SELECT app_created_by_attach('ticket_messages')`);

    // ---- permissions ------------------------------------------------------------------------------------------------
    for (const [action, target, description, assignable] of CATALOG) {
      await q.query(
        `INSERT INTO "permissions" ("resource", "action", "target", "description", "project_assignable") VALUES ('ticket', $1, $2, $3, $4)`,
        [action, target, description, assignable],
      );
    }
    for (const [role, scope, target, actions] of GRANTS) {
      await q.query(
        `INSERT INTO "role_permissions" ("role_id", "resource", "action", "target")
         SELECT r."id", 'ticket', a, $3::permission_target FROM "roles" r, unnest($4::text[]) AS a
         WHERE r."name" = $1 AND r."scope" = $2::role_scope AND r."is_system" AND r."project_id" IS NULL`,
        [role, scope, target, [...actions]],
      );
    }

    // ---- the audit log starts recording the ticket tables here. (The permission rows above are logged without an actor,
    // ---- like what the earlier migrations seeded.) ------------------------------------------------------------------------
    await q.query(`SELECT app_audit_attach('tickets', '{}'::jsonb)`);
    await q.query(`SELECT app_audit_attach('ticket_messages', $1::jsonb)`, [
      JSON.stringify({
        redact: ['content'],
        projectLookup: { table: 'tickets', key: 'id', column: 'project_id', via: 'ticket_id' },
      }),
    ]);
    await q.query(`SELECT app_audit_attach('ticket_message_documents', $1::jsonb)`, [JSON.stringify({ project: '-' })]);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DELETE FROM "role_permissions" WHERE "resource" = 'ticket'`);
    await q.query(`DELETE FROM "permissions" WHERE "resource" = 'ticket'`);

    for (const table of ['ticket_message_documents', 'ticket_messages', 'tickets']) {
      await q.query(`DROP TRIGGER IF EXISTS "trg_${table}_audit" ON "${table}"`);
      await q.query(`DROP TRIGGER IF EXISTS "trg_${table}_created_by" ON "${table}"`);
      await q.query(`DROP TRIGGER IF EXISTS "trg_${table}_guard" ON "${table}"`);
    }
    await q.query(`DROP TABLE "ticket_message_documents"`);
    await q.query(`DROP TABLE "ticket_messages"`);
    await q.query(`DROP TABLE "tickets"`);
    await q.query(`DROP FUNCTION "ticket_message_documents_guard"()`);
    await q.query(`DROP FUNCTION "ticket_messages_guard"()`);
    await q.query(`DROP FUNCTION "tickets_guard"()`);
    await q.query(`DROP TYPE "public"."ticket_status"`);
    await q.query(`DROP TYPE "public"."ticket_subject"`);
  }
}
