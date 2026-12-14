import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Documents: the files owners upload for their shares in a parcel, and the review project members give them.
 *
 *   - A document belongs to a share: (parcel_id, owner_id) is a foreign key to `parcel_ownerships`, `ON DELETE RESTRICT`.
 *     Documents are never deleted (a trigger refuses it; owners "delete" by setting `deleted_at`), so removing a share,
 *     an owner or a parcel that has ever had a document is refused (the database filter answers 409 STILL_REFERENCED).
 *   - `project_id` is the project of the parcel; a trigger enforces it and keeps the file and the share from changing.
 *   - `status`: pending -> review -> approved | rejected. A rejection carries its reason, a decision carries who made it.
 *   - The file itself lives on the file server (`file_remote_path`, stored encrypted by the server); `content_sha256`
 *     is the hash of the original bytes, checked on every download.
 *   - Creator (`created_by`) and the audit log are attached like on the other tables.
 *   - Permissions: `document:approve|reject|review`. Project roles can only hold them on the `others` target, so nobody
 *     decides on their own documents. Grants of the predefined roles are in PROJECT_GRANTS: adjust them to taste.
 */
const STATUSES = ['pending', 'review', 'rejected', 'approved'];

const VERBS: Record<string, string> = { approve: 'تأیید', reject: 'رد', review: 'بررسی' };
const TARGET_TEXT: Record<string, (verb: string) => string> = {
  own: (verb) => `${verb} مدرکی که به خود کاربر تعلق دارد`,
  others: (verb) => `${verb} مدارک دیگر مالکان`,
  any: (verb) => `${verb} همهٔ مدارک`,
};

/** Predefined project roles and the decisions they may take on documents of others. */
const PROJECT_GRANTS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ['project-owner', ['approve', 'reject', 'review']],
  ['manager', ['approve', 'reject', 'review']],
  ['editor', ['review']],
];

export class Documents1796124000008 implements MigrationInterface {
  name = 'Documents1796124000008';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TYPE "public"."document_status" AS ENUM(${STATUSES.map((s) => `'${s}'`).join(', ')})`);

    await q.query(`
      CREATE TABLE "documents" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_by" uuid,
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "parcel_id" uuid NOT NULL,
        "owner_id" uuid NOT NULL,
        "title" character varying(200) NOT NULL,
        "description" text,
        "status" "public"."document_status" NOT NULL DEFAULT 'pending',
        "file_name" character varying(255) NOT NULL,
        "mime_type" character varying(100) NOT NULL,
        "size_bytes" integer NOT NULL,
        "content_sha256" character(64) NOT NULL,
        "file_remote_path" character varying(1024) NOT NULL,
        "rejection_reason" text,
        "reviewed_by" uuid,
        "reviewed_at" TIMESTAMP WITH TIME ZONE,
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "ck_documents__title_not_blank" CHECK (btrim("title") <> ''),
        CONSTRAINT "ck_documents__size_bytes_positive" CHECK ("size_bytes" > 0),
        CONSTRAINT "ck_documents__content_sha256_format" CHECK ("content_sha256" ~ '^[0-9a-f]{64}$'),
        CONSTRAINT "ck_documents__rejection_reason_iff_rejected" CHECK (("status" = 'rejected') = ("rejection_reason" IS NOT NULL)),
        CONSTRAINT "ck_documents__reviewer_iff_not_pending" CHECK (("status" = 'pending') = ("reviewed_by" IS NULL AND "reviewed_at" IS NULL)),
        CONSTRAINT "pk_documents" PRIMARY KEY ("id")
      )`);

    await q.query(`CREATE UNIQUE INDEX "uq_documents__file_remote_path" ON "documents" ("file_remote_path")`);
    await q.query(`CREATE INDEX "ix_documents__project_id_status" ON "documents" ("project_id", "status")`);
    await q.query(`CREATE INDEX "ix_documents__parcel_id_owner_id" ON "documents" ("parcel_id", "owner_id")`);
    await q.query(`CREATE INDEX "ix_documents__reviewed_by" ON "documents" ("reviewed_by")`);
    await q.query(`CREATE INDEX "ix_documents__created_by" ON "documents" ("created_by")`);

    await q.query(`
      ALTER TABLE "documents" ADD CONSTRAINT "fk_documents__project_id__projects"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "documents" ADD CONSTRAINT "fk_documents__parcel_id_owner_id__parcel_ownerships"
      FOREIGN KEY ("parcel_id", "owner_id") REFERENCES "parcel_ownerships"("parcel_id", "owner_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "documents" ADD CONSTRAINT "fk_documents__reviewed_by__users"
      FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "documents" ADD CONSTRAINT "fk_created_by__users"
      FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);

    // ---- invariants -------------------------------------------------------------------------------------------------
    await q.query(`
      CREATE FUNCTION documents_guard() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE v_project uuid;
      BEGIN
        IF TG_OP = 'DELETE' THEN
          RAISE EXCEPTION 'documents are never deleted; set deleted_at instead'
            USING ERRCODE = 'check_violation', DETAIL = 'DOCUMENT_NOT_DELETABLE';
        END IF;
        IF TG_OP = 'UPDATE' AND (
             NEW.project_id <> OLD.project_id OR NEW.parcel_id <> OLD.parcel_id OR NEW.owner_id <> OLD.owner_id
             OR NEW.file_remote_path <> OLD.file_remote_path OR NEW.content_sha256 <> OLD.content_sha256
             OR NEW.file_name <> OLD.file_name OR NEW.mime_type <> OLD.mime_type OR NEW.size_bytes <> OLD.size_bytes) THEN
          RAISE EXCEPTION 'the file and the share of document % cannot change', OLD.id
            USING ERRCODE = 'check_violation', DETAIL = 'DOCUMENT_IMMUTABLE';
        END IF;
        IF TG_OP = 'INSERT' THEN
          SELECT project_id INTO v_project FROM parcels WHERE id = NEW.parcel_id;
          IF v_project IS DISTINCT FROM NEW.project_id THEN
            RAISE EXCEPTION 'document % does not belong to the project of its parcel', NEW.id
              USING ERRCODE = 'check_violation', DETAIL = 'PROJECT_MISMATCH';
          END IF;
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_documents_guard BEFORE INSERT OR UPDATE OR DELETE ON documents
      FOR EACH ROW EXECUTE FUNCTION documents_guard()`);

    await q.query(`SELECT app_created_by_attach('documents')`);
    await q.query(`SELECT app_audit_attach('documents', '{}'::jsonb)`);

    // ---- permissions ------------------------------------------------------------------------------------------------
    for (const [action, verb] of Object.entries(VERBS)) {
      for (const target of ['own', 'others', 'any']) {
        await q.query(
          `INSERT INTO "permissions" ("resource", "action", "target", "description", "project_assignable") VALUES ('document', $1, $2, $3, $4)`,
          [action, target, TARGET_TEXT[target](verb), target === 'others'],
        );
      }
    }
    await q.query(
      `INSERT INTO "role_permissions" ("role_id", "resource", "action", "target")
       SELECT r."id", 'document', a, 'any' FROM "roles" r, unnest($1::text[]) AS a
       WHERE r."name" = 'superadmin' AND r."scope" = 'system' AND r."is_system" AND r."project_id" IS NULL`,
      [Object.keys(VERBS)],
    );
    for (const [role, actions] of PROJECT_GRANTS) {
      await q.query(
        `INSERT INTO "role_permissions" ("role_id", "resource", "action", "target")
         SELECT r."id", 'document', a, 'others' FROM "roles" r, unnest($2::text[]) AS a
         WHERE r."name" = $1 AND r."is_system" AND r."project_id" IS NULL AND r."scope" = 'project'`,
        [role, [...actions]],
      );
    }
  }

  async down(q: QueryRunner): Promise<void> {
    const actions = Object.keys(VERBS);
    await q.query(`DELETE FROM "role_permissions" WHERE "resource" = 'document' AND "action" = ANY($1::text[])`, [actions]);
    await q.query(`DELETE FROM "permissions" WHERE "resource" = 'document' AND "action" = ANY($1::text[])`, [actions]);

    await q.query(`DROP TRIGGER IF EXISTS "trg_documents_guard" ON "documents"`);
    await q.query(`DROP TRIGGER IF EXISTS "trg_documents_audit" ON "documents"`);
    await q.query(`DROP TRIGGER IF EXISTS "trg_documents_created_by" ON "documents"`);
    await q.query(`DROP FUNCTION "documents_guard"()`);
    await q.query(`DROP TABLE "documents"`);
    await q.query(`DROP TYPE "public"."document_status"`);
  }
}
