import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Who made each record, and a log of every change.
 *
 * 1. Creator. Ten tables get `created_by` (a user; null for records nobody created). A `BEFORE` trigger fills it from
 *    the acting user on insert and keeps it from ever changing; the acting user reaches the database as the session
 *    setting `app.user_id` (see `modules/audit/audit-context.ts`). `ON DELETE RESTRICT`: the account of a creator
 *    cannot be deleted while records point to it. No backfill: existing records have no creator.
 *
 * 2. Audit log. `audit_logs` is append-only (triggers refuse update, delete and truncate). An `AFTER` trigger on
 *    every table except `sessions`, `otp_challenges` and the log itself records create / update / delete with the
 *    actor, the project of the record, the changed columns as `{old, new}` and the client (`app.session_id`,
 *    `app.ip`, `app.user_agent`, `app.request_id`). Secrets are `[redacted]`, geometries an `md5:` fingerprint,
 *    bookkeeping columns are left out, and an update that changes nothing but those writes no entry. `actor_id`
 *    is restricted like `created_by`.
 *    New tables: add `created_by` + `app_created_by_attach('t')` and `app_audit_attach('t', '{...}')` in the
 *    migration that creates them. Tables of the workflow library are not covered.
 *
 * 3. Permissions. Region, block, boundary and role now have an "own" relation (created by me), so they offer all three
 *    targets like every other resource: `any` becomes system-only and project roles hold `own` and `others`
 *    instead. The new resource `audit` has `read` with all three targets; system roles `superadmin` and
 *    `system_auditor` get `any`.
 */
const CREATOR_TABLES = [
  'users',
  'roles',
  'user_role_assignments',
  'projects',
  'regions',
  'blocks',
  'boundaries',
  'parcels',
  'parcel_ownerships',
  'owners',
];

/** Per table options of `app_audit_row`; see that function. */
const AUDITED_TABLES: Record<string, Record<string, unknown>> = {
  users: { redact: ['password_hash'], ignore: ['failed_login_count'], project: '-' },
  roles: {},
  user_role_assignments: {},
  projects: { project: 'id' },
  regions: {},
  blocks: {},
  boundaries: { fingerprint: ['geometry'], ignore: ['computed_area_m2'] },
  parcels: {},
  parcel_ownerships: {
    id: ['parcel_id', 'owner_id'],
    projectLookup: { table: 'parcels', key: 'id', column: 'project_id', via: 'parcel_id' },
  },
  owners: {},
  permissions: { id: ['resource', 'action', 'target'], project: '-' },
  role_permissions: {
    id: ['role_id', 'resource', 'action', 'target'],
    projectLookup: { table: 'roles', key: 'id', column: 'project_id', via: 'role_id' },
  },
};

const NOW_OWN_RESOURCES = ['region', 'block', 'boundary', 'role'];
const IN_NOW_OWN = NOW_OWN_RESOURCES.map((r) => `'${r}'`).join(', ');

export class AuditAndCreators1796124000007 implements MigrationInterface {
  name = 'AuditAndCreators1796124000007';

  async up(q: QueryRunner): Promise<void> {
    // ---- the acting user, as the triggers see it -----------------------------------------------------------------
    await q.query(`
      CREATE FUNCTION app_set_created_by() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          IF NEW.created_by IS NULL THEN
            NEW.created_by := NULLIF(current_setting('app.user_id', true), '')::uuid;
          END IF;
        ELSE
          NEW.created_by := OLD.created_by;
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE FUNCTION app_created_by_attach(tbl regclass) RETURNS void LANGUAGE plpgsql AS $$
      BEGIN
        EXECUTE format(
          'CREATE TRIGGER %I BEFORE INSERT OR UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION app_set_created_by()',
          'trg_' || (SELECT relname FROM pg_class WHERE oid = tbl) || '_created_by', tbl);
      END $$`);

    for (const table of CREATOR_TABLES) {
      await q.query(`ALTER TABLE "${table}" ADD "created_by" uuid`);
      await q.query(`
        ALTER TABLE "${table}" ADD CONSTRAINT "fk_created_by__users"
        FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
      await q.query(`CREATE INDEX "ix_${table}__created_by" ON "${table}" ("created_by")`);
      await q.query(`SELECT app_created_by_attach('${table}')`);
    }

    // ---- the log -------------------------------------------------------------------------------------------------
    await q.query(`CREATE TYPE "public"."audit_action" AS ENUM('create', 'update', 'delete')`);
    await q.query(`
      CREATE TABLE "audit_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "actor_id" uuid,
        "action" "public"."audit_action" NOT NULL,
        "table_name" character varying NOT NULL,
        "record_id" character varying NOT NULL,
        "project_id" uuid,
        "changes" jsonb NOT NULL,
        "session_id" uuid,
        "ip" character varying,
        "user_agent" character varying,
        "request_id" character varying,
        CONSTRAINT "pk_audit_logs" PRIMARY KEY ("id")
      )`);
    await q.query(`
      ALTER TABLE "audit_logs" ADD CONSTRAINT "fk_audit_logs__actor_id__users"
      FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    await q.query(`CREATE INDEX "ix_audit_logs__project_id__created_at" ON "audit_logs" ("project_id", "created_at")`);
    await q.query(`CREATE INDEX "ix_audit_logs__table_name__record_id" ON "audit_logs" ("table_name", "record_id")`);
    await q.query(`CREATE INDEX "ix_audit_logs__actor_id__created_at" ON "audit_logs" ("actor_id", "created_at")`);

    await q.query(`
      CREATE FUNCTION app_audit_protect() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        RAISE EXCEPTION 'audit_logs is append-only' USING ERRCODE = 'insufficient_privilege';
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_audit_logs_protect BEFORE UPDATE OR DELETE ON audit_logs
      FOR EACH ROW EXECUTE FUNCTION app_audit_protect()`);
    await q.query(`
      CREATE TRIGGER trg_audit_logs_protect_truncate BEFORE TRUNCATE ON audit_logs
      FOR EACH STATEMENT EXECUTE FUNCTION app_audit_protect()`);

    await q.query(`
      CREATE FUNCTION app_audit_mask(col text, val jsonb, redact text[], fingerprint text[]) RETURNS jsonb
      LANGUAGE sql IMMUTABLE AS $$
        SELECT CASE
          WHEN col = ANY(redact) THEN '"[redacted]"'::jsonb
          WHEN col = ANY(fingerprint) THEN to_jsonb('md5:' || md5(val::text))
          ELSE val
        END $$`);
    // Options (JSON argument of the trigger): redact[], fingerprint[], ignore[] (columns), id[] (key columns, default
    // ["id"]), project (column holding the project, default "project_id", "-" for none), projectLookup
    // {table, key, column, via} (the project is that of the row of `table` whose `key` equals this row's `via`).
    await q.query(`
      CREATE FUNCTION app_audit_row() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE
        cfg jsonb := COALESCE(NULLIF(TG_ARGV[0], '')::jsonb, '{}'::jsonb);
        ignore text[] := ARRAY['created_at', 'updated_at', 'created_by']
          || COALESCE(ARRAY(SELECT jsonb_array_elements_text(cfg -> 'ignore')), '{}');
        redact text[] := COALESCE(ARRAY(SELECT jsonb_array_elements_text(cfg -> 'redact')), '{}');
        fingerprint text[] := COALESCE(ARRAY(SELECT jsonb_array_elements_text(cfg -> 'fingerprint')), '{}');
        id_cols text[] := CASE WHEN cfg ? 'id' THEN ARRAY(SELECT jsonb_array_elements_text(cfg -> 'id')) ELSE ARRAY['id'] END;
        old_j jsonb; new_j jsonb; row_j jsonb;
        changes jsonb := '{}'::jsonb;
        k text; v_old jsonb; v_new jsonb;
        rec_id text; proj uuid; lookup jsonb; act audit_action;
      BEGIN
        IF TG_OP = 'INSERT' THEN
          new_j := to_jsonb(NEW); row_j := new_j; act := 'create';
        ELSIF TG_OP = 'UPDATE' THEN
          old_j := to_jsonb(OLD); new_j := to_jsonb(NEW); row_j := new_j; act := 'update';
        ELSE
          old_j := to_jsonb(OLD); row_j := old_j; act := 'delete';
        END IF;

        FOR k IN SELECT jsonb_object_keys(row_j) LOOP
          CONTINUE WHEN k = ANY(ignore);
          v_old := old_j -> k; v_new := new_j -> k;
          IF TG_OP = 'UPDATE' THEN
            CONTINUE WHEN v_old IS NOT DISTINCT FROM v_new;
            changes := changes || jsonb_build_object(k, jsonb_build_object(
              'old', app_audit_mask(k, v_old, redact, fingerprint), 'new', app_audit_mask(k, v_new, redact, fingerprint)));
          ELSIF TG_OP = 'INSERT' THEN
            CONTINUE WHEN v_new = 'null'::jsonb;
            changes := changes || jsonb_build_object(k, jsonb_build_object('new', app_audit_mask(k, v_new, redact, fingerprint)));
          ELSE
            CONTINUE WHEN v_old = 'null'::jsonb;
            changes := changes || jsonb_build_object(k, jsonb_build_object('old', app_audit_mask(k, v_old, redact, fingerprint)));
          END IF;
        END LOOP;
        IF TG_OP = 'UPDATE' AND changes = '{}'::jsonb THEN RETURN NULL; END IF;

        SELECT string_agg(row_j ->> c, ':' ORDER BY ord) INTO rec_id FROM unnest(id_cols) WITH ORDINALITY AS t(c, ord);
        IF cfg ? 'projectLookup' THEN
          lookup := cfg -> 'projectLookup';
          EXECUTE format('SELECT %I::uuid FROM %I WHERE %I = $1', lookup ->> 'column', lookup ->> 'table', lookup ->> 'key')
            INTO proj USING (row_j ->> (lookup ->> 'via'))::uuid;
        ELSE
          proj := NULLIF(row_j ->> COALESCE(cfg ->> 'project', 'project_id'), '')::uuid;
        END IF;

        INSERT INTO audit_logs (actor_id, action, table_name, record_id, project_id, changes, session_id, ip, user_agent, request_id)
        VALUES (
          NULLIF(current_setting('app.user_id', true), '')::uuid, act, TG_TABLE_NAME, rec_id, proj, changes,
          NULLIF(current_setting('app.session_id', true), '')::uuid,
          NULLIF(current_setting('app.ip', true), ''),
          NULLIF(current_setting('app.user_agent', true), ''),
          NULLIF(current_setting('app.request_id', true), ''));
        RETURN NULL;
      END $$`);
    await q.query(`
      CREATE FUNCTION app_audit_attach(tbl regclass, cfg jsonb DEFAULT '{}'::jsonb) RETURNS void LANGUAGE plpgsql AS $$
      BEGIN
        EXECUTE format(
          'CREATE TRIGGER %I AFTER INSERT OR UPDATE OR DELETE ON %s FOR EACH ROW EXECUTE FUNCTION app_audit_row(%L)',
          'trg_' || (SELECT relname FROM pg_class WHERE oid = tbl) || '_audit', tbl, cfg::text);
      END $$`);

    // ---- permissions -----------------------------------------------------------------------------------------------
    await q.query(`
      INSERT INTO "permissions" ("resource", "action", "target", "description", "project_assignable")
      SELECT p."resource", p."action", t."target", p."description", p."project_assignable"
      FROM "permissions" p
      CROSS JOIN (VALUES ('own'::permission_target), ('others'::permission_target)) AS t("target")
      WHERE p."resource" IN (${IN_NOW_OWN}) AND p."target" = 'any'`);
    await q.query(`
      INSERT INTO "role_permissions" ("role_id", "resource", "action", "target")
      SELECT rp."role_id", rp."resource", rp."action", t."target"
      FROM "role_permissions" rp JOIN "roles" r ON r."id" = rp."role_id"
      CROSS JOIN (VALUES ('own'::permission_target), ('others'::permission_target)) AS t("target")
      WHERE r."scope" = 'project' AND rp."resource" IN (${IN_NOW_OWN}) AND rp."target" = 'any'
      ON CONFLICT DO NOTHING`);
    await q.query(`
      DELETE FROM "role_permissions" rp USING "roles" r
      WHERE r."id" = rp."role_id" AND r."scope" = 'project' AND rp."resource" IN (${IN_NOW_OWN}) AND rp."target" = 'any'`);
    await q.query(`UPDATE "permissions" SET "project_assignable" = false WHERE "resource" IN (${IN_NOW_OWN}) AND "target" = 'any'`);

    await q.query(`
      INSERT INTO "permissions" ("resource", "action", "target", "description", "project_assignable")
      VALUES ('audit', 'read', 'own', $1, true), ('audit', 'read', 'others', $2, true), ('audit', 'read', 'any', $3, false)`,
      [
        'مشاهده تغییراتی که خود کاربر ایجاد کرده است',
        'مشاهده تغییراتی که دیگر کاربران پروژه ایجاد کرده‌اند',
        'مشاهده همه تغییرات',
      ],
    );
    await q.query(`
      INSERT INTO "role_permissions" ("role_id", "resource", "action", "target")
      SELECT r."id", 'audit', 'read', 'any' FROM "roles" r
      WHERE r."name" IN ('superadmin', 'system_auditor') AND r."scope" = 'system' AND r."is_system" AND r."project_id" IS NULL`);

    // ---- recording starts here: the seeding above is not logged ------------------------------------------------------
    for (const [table, options] of Object.entries(AUDITED_TABLES)) {
      await q.query(`SELECT app_audit_attach('${table}', $1::jsonb)`, [JSON.stringify(options)]);
    }
  }

  async down(q: QueryRunner): Promise<void> {
    for (const table of Object.keys(AUDITED_TABLES)) {
      await q.query(`DROP TRIGGER IF EXISTS "trg_${table}_audit" ON "${table}"`);
    }

    await q.query(`DELETE FROM "role_permissions" WHERE "resource" = 'audit'`);
    await q.query(`DELETE FROM "permissions" WHERE "resource" = 'audit'`);
    // project roles held own + others on these resources: they hold `any` again
    await q.query(`
      INSERT INTO "role_permissions" ("role_id", "resource", "action", "target")
      SELECT DISTINCT rp."role_id", rp."resource", rp."action", 'any'
      FROM "role_permissions" rp JOIN "roles" r ON r."id" = rp."role_id"
      WHERE r."scope" = 'project' AND rp."resource" IN (${IN_NOW_OWN}) AND rp."target" <> 'any'
      ON CONFLICT DO NOTHING`);
    await q.query(`UPDATE "permissions" SET "project_assignable" = (SELECT o."project_assignable" FROM "permissions" o WHERE o."resource" = "permissions"."resource" AND o."action" = "permissions"."action" AND o."target" = 'own') WHERE "resource" IN (${IN_NOW_OWN}) AND "target" = 'any'`);
    await q.query(`DELETE FROM "role_permissions" WHERE "resource" IN (${IN_NOW_OWN}) AND "target" <> 'any'`);
    await q.query(`DELETE FROM "permissions" WHERE "resource" IN (${IN_NOW_OWN}) AND "target" <> 'any'`);

    await q.query(`DROP TABLE "audit_logs"`);
    await q.query(`DROP TYPE "public"."audit_action"`);
    await q.query(`DROP FUNCTION app_audit_attach(regclass, jsonb)`);
    await q.query(`DROP FUNCTION app_audit_row()`);
    await q.query(`DROP FUNCTION app_audit_mask(text, jsonb, text[], text[])`);
    await q.query(`DROP FUNCTION app_audit_protect()`);

    for (const table of [...CREATOR_TABLES].reverse()) {
      await q.query(`DROP TRIGGER IF EXISTS "trg_${table}_created_by" ON "${table}"`);
      await q.query(`DROP INDEX "ix_${table}__created_by"`);
      await q.query(`ALTER TABLE "${table}" DROP CONSTRAINT "fk_created_by__users"`);
      await q.query(`ALTER TABLE "${table}" DROP COLUMN "created_by"`);
    }
    await q.query(`DROP FUNCTION app_created_by_attach(regclass)`);
    await q.query(`DROP FUNCTION app_set_created_by()`);
  }
}
