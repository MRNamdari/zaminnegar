import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Owner portal groundwork:
 *   - `owners.user_id`: the account that signs in as this owner record (at most one record per project per account)
 *   - `sessions.step_up_at`: when the session last re-proved the phone (fresh OTP), for destructive owner actions
 *   - the `document` permissions, granted to the predefined project roles so staff can review owners' documents
 *
 * Owners themselves get no role: their access is derived from `owners.user_id` (see `AbilityFactory.ownerRules`).
 */
const DOCUMENT_PERMISSIONS = [
  ['create', 'ایجاد مدرک'],
  ['read', 'مشاهده مدرک'],
  ['update', 'ویرایش مدرک'],
  ['delete', 'حذف مدرک'],
] as const;

const ROLE_ACTIONS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ['owner', ['create', 'read', 'update', 'delete']],
  ['manager', ['create', 'read', 'update', 'delete']],
  ['editor', ['create', 'read', 'update']],
  ['viewer', ['read']],
];

export class OwnerPortal1796124000002 implements MigrationInterface {
  name = 'OwnerPortal1796124000002';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "owners" ADD "user_id" uuid`);
    await q.query(`
      ALTER TABLE "owners" ADD CONSTRAINT "fk_owners__user_id__users"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    await q.query(`CREATE INDEX "ix_owners__user_id" ON "owners" ("user_id")`);
    await q.query(
      `CREATE UNIQUE INDEX "uq_owners__project_id__user_id" ON "owners" ("project_id", "user_id") WHERE "user_id" IS NOT NULL`,
    );

    for (const [action, description] of DOCUMENT_PERMISSIONS) {
      await q.query(
        `INSERT INTO "permissions" ("resource", "action", "description", "project_assignable") VALUES ('document', $1, $2, true)`,
        [action, description],
      );
    }
    for (const [role, actions] of ROLE_ACTIONS) {
      await q.query(
        `INSERT INTO "role_permissions" ("role_id", "resource", "action")
         SELECT r."id", 'document', a FROM "roles" r, unnest($2::text[]) AS a
         WHERE r."name" = $1 AND r."is_system" = true AND r."project_id" IS NULL AND r."scope" = 'project'`,
        [role, [...actions]],
      );
    }
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DELETE FROM "role_permissions" WHERE "resource" = 'document'`);
    await q.query(`DELETE FROM "permissions" WHERE "resource" = 'document'`);
    await q.query(`DROP INDEX "uq_owners__project_id__user_id"`);
    await q.query(`DROP INDEX "ix_owners__user_id"`);
    await q.query(`ALTER TABLE "owners" DROP CONSTRAINT "fk_owners__user_id__users"`);
    await q.query(`ALTER TABLE "owners" DROP COLUMN "user_id"`);
  }
}
