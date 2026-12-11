import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * A permission now says which records it reaches, relative to the caller: `own`, `others` or `any`
 * (`permission_target`). The catalog (`permissions`) and the grants (`role_permissions`) both gain the target.
 *
 *   - Resources that have an "own" relation (project, parcel, ownership, owner, document, user, member) offer all
 *     three targets; `any` is system-only (`project_assignable = false`), so a project role holds `own` and/or
 *     `others` there. `project:create` is the one exception: it has no record to relate to and stays `any`.
 *   - Resources without one (boundary, region, block, role) keep a single `any` permission, assignable as before.
 *
 * Existing grants are carried over: a system role holds `any`; a project role holds `own` and `others` (together
 * what it held before) on resources with an own relation, `any` on the others; the predefined project role `owner`
 * (the owner of land) holds `own` only. What every account may do with its own account and membership used to be
 * hard-coded; it is now stored on the system role `user` (and on the new system role `owner_account`, given to the
 * accounts made for owner records, which must not create projects).
 *
 * No data is invented beyond that: roles created by staff keep exactly what they held.
 */
const OWNABLE = ['project', 'parcel', 'ownership', 'owner', 'document', 'user', 'member'];
const OWNABLE_SQL = OWNABLE.map((r) => `'${r}'`).join(', ');

const SELF_SERVICE: ReadonlyArray<readonly [string, string]> = [
  ['user', 'read'],
  ['user', 'update'],
  ['member', 'read'],
  ['member', 'delete'],
];

export class PermissionTargets1796124000006 implements MigrationInterface {
  name = 'PermissionTargets1796124000006';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TYPE "public"."permission_target" AS ENUM('own', 'others', 'any')`);

    // ---- detach everything that depends on the old keys ------------------------------------------------------
    await q.query(`DROP TRIGGER IF EXISTS trg_role_permissions_check_grantable ON role_permissions`);
    await q.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT "fk_role_permissions__resource_action__permissions"`);
    await q.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT "pk_role_permissions"`);
    await q.query(`ALTER TABLE "permissions" DROP CONSTRAINT "pk_permissions"`);

    // ---- the catalog -----------------------------------------------------------------------------------------
    await q.query(`ALTER TABLE "permissions" ADD "target" "public"."permission_target"`);
    await q.query(`
      UPDATE "permissions" SET "target" = 'any'
      WHERE "resource" NOT IN (${OWNABLE_SQL}) OR ("resource" = 'project' AND "action" = 'create')`);
    await q.query(`
      INSERT INTO "permissions" ("resource", "action", "target", "description", "project_assignable")
      SELECT p."resource", p."action", t."target", p."description",
             CASE WHEN t."target" = 'any' THEN false ELSE p."project_assignable" END
      FROM "permissions" p
      CROSS JOIN (VALUES ('own'::permission_target), ('others'::permission_target), ('any'::permission_target)) AS t("target")
      WHERE p."target" IS NULL`);
    await q.query(`DELETE FROM "permissions" WHERE "target" IS NULL`);
    await q.query(`ALTER TABLE "permissions" ALTER COLUMN "target" SET NOT NULL`);
    await q.query(
      `ALTER TABLE "permissions" ADD CONSTRAINT "pk_permissions" PRIMARY KEY ("resource", "action", "target")`,
    );

    // ---- the grants ------------------------------------------------------------------------------------------
    await q.query(`ALTER TABLE "role_permissions" ADD "target" "public"."permission_target"`);
    const isOwnerRole = `(r."name" = 'owner' AND r."is_system" AND r."project_id" IS NULL AND r."scope" = 'project')`;
    const isProjectScoped = `(r."scope" = 'project' AND rp."resource" IN (${OWNABLE_SQL}) AND NOT (rp."resource" = 'project' AND rp."action" = 'create'))`;
    // a project role that held a permission on records of an ownable resource keeps it for both kinds of records
    await q.query(`
      INSERT INTO "role_permissions" ("role_id", "resource", "action", "target")
      SELECT rp."role_id", rp."resource", rp."action", 'others'
      FROM "role_permissions" rp JOIN "roles" r ON r."id" = rp."role_id"
      WHERE rp."target" IS NULL AND ${isProjectScoped} AND NOT ${isOwnerRole}`);
    await q.query(`
      UPDATE "role_permissions" rp SET "target" = 'own'
      FROM "roles" r
      WHERE r."id" = rp."role_id" AND rp."target" IS NULL AND ${isProjectScoped}`);
    await q.query(`UPDATE "role_permissions" SET "target" = 'any' WHERE "target" IS NULL`);
    await q.query(`ALTER TABLE "role_permissions" ALTER COLUMN "target" SET NOT NULL`);
    await q.query(
      `ALTER TABLE "role_permissions" ADD CONSTRAINT "pk_role_permissions" PRIMARY KEY ("role_id", "resource", "action", "target")`,
    );
    await q.query(`
      ALTER TABLE "role_permissions" ADD CONSTRAINT "fk_role_permissions__resource_action__permissions"
      FOREIGN KEY ("resource", "action", "target") REFERENCES "permissions"("resource", "action", "target")
      ON DELETE CASCADE ON UPDATE NO ACTION`);

    await q.query(`
      CREATE OR REPLACE FUNCTION role_permissions_check_grantable() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE v_scope role_scope; v_assignable boolean;
      BEGIN
        SELECT scope INTO v_scope FROM roles WHERE id = NEW.role_id;
        SELECT project_assignable INTO v_assignable FROM permissions
          WHERE resource = NEW.resource AND action = NEW.action AND target = NEW.target;
        IF v_scope = 'project' AND v_assignable IS DISTINCT FROM true THEN
          RAISE EXCEPTION 'permission %:%:% cannot be held by a project role', NEW.resource, NEW.action, NEW.target
            USING ERRCODE = 'check_violation', DETAIL = 'PERMISSION_NOT_GRANTABLE';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_role_permissions_check_grantable BEFORE INSERT OR UPDATE ON role_permissions
      FOR EACH ROW EXECUTE FUNCTION role_permissions_check_grantable()`);

    // ---- self service: what used to be built into the application ----------------------------------------------
    const created = (await q.query(
      `INSERT INTO "roles" ("name", "description", "display_name", "scope", "is_system")
       VALUES ('owner_account', $1, $2, 'system', true) RETURNING "id"`,
      ['حساب ساخته‌شده برای مالک؛ فقط به حساب و عضویت خود دسترسی دارد', 'حساب مالک'],
    )) as Array<{ id: string }>;
    const roleIds = [
      created[0].id,
      ...((await q.query(
        `SELECT "id" FROM "roles" WHERE "name" = 'user' AND "scope" = 'system' AND "is_system" AND "project_id" IS NULL`,
      )) as Array<{ id: string }>).map((row) => row.id),
    ];
    for (const roleId of roleIds) {
      await q.query(
        `INSERT INTO "role_permissions" ("role_id", "resource", "action", "target")
         SELECT $1, p.resource, p.action, 'own' FROM unnest($2::text[], $3::text[]) AS p(resource, action)
         ON CONFLICT DO NOTHING`,
        [roleId, SELF_SERVICE.map(([resource]) => resource), SELF_SERVICE.map(([, action]) => action)],
      );
    }
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TRIGGER IF EXISTS trg_role_permissions_check_grantable ON role_permissions`);
    await q.query(`DELETE FROM "roles" WHERE "name" = 'owner_account' AND "scope" = 'system' AND "is_system"`);
    await q.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT "fk_role_permissions__resource_action__permissions"`);
    await q.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT "pk_role_permissions"`);

    // `any` was system-only on ownable resources; what a project role held is what `others` allowed
    await q.query(`
      UPDATE "permissions" a SET "project_assignable" = o."project_assignable"
      FROM "permissions" o
      WHERE o."resource" = a."resource" AND o."action" = a."action" AND o."target" = 'others' AND a."target" = 'any'`);
    await q.query(`
      DELETE FROM "role_permissions" a USING "role_permissions" b
      WHERE a."role_id" = b."role_id" AND a."resource" = b."resource" AND a."action" = b."action" AND a.ctid > b.ctid`);
    await q.query(`ALTER TABLE "role_permissions" DROP COLUMN "target"`);
    await q.query(`ALTER TABLE "permissions" DROP CONSTRAINT "pk_permissions"`);
    await q.query(`DELETE FROM "permissions" WHERE "target" <> 'any'`);
    await q.query(`ALTER TABLE "permissions" DROP COLUMN "target"`);
    await q.query(`ALTER TABLE "permissions" ADD CONSTRAINT "pk_permissions" PRIMARY KEY ("resource", "action")`);
    await q.query(
      `ALTER TABLE "role_permissions" ADD CONSTRAINT "pk_role_permissions" PRIMARY KEY ("role_id", "resource", "action")`,
    );
    await q.query(`
      ALTER TABLE "role_permissions" ADD CONSTRAINT "fk_role_permissions__resource_action__permissions"
      FOREIGN KEY ("resource", "action") REFERENCES "permissions"("resource", "action") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await q.query(`
      CREATE OR REPLACE FUNCTION role_permissions_check_grantable() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE v_scope role_scope; v_assignable boolean;
      BEGIN
        SELECT scope INTO v_scope FROM roles WHERE id = NEW.role_id;
        SELECT project_assignable INTO v_assignable FROM permissions WHERE resource = NEW.resource AND action = NEW.action;
        IF v_scope = 'project' AND v_assignable IS DISTINCT FROM true THEN
          RAISE EXCEPTION 'permission %:% cannot be held by a project role', NEW.resource, NEW.action
            USING ERRCODE = 'check_violation', DETAIL = 'PERMISSION_NOT_GRANTABLE';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_role_permissions_check_grantable BEFORE INSERT OR UPDATE ON role_permissions
      FOR EACH ROW EXECUTE FUNCTION role_permissions_check_grantable()`);
    await q.query(`DROP TYPE "public"."permission_target"`);
  }
}
