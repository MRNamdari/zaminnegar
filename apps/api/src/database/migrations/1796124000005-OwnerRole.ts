import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Role names:
 *   - the predefined project role `owner` (administers a project) is renamed `project-owner`;
 *   - a new predefined project role `owner` is the role of the owner of land: every user that has an owner record in
 *     a project holds it there. Its permissions say what an owner may do (read parcels and ownerships, and handle
 *     documents); the application narrows each of them to the holder's own records, and approved documents to
 *     read-only (see `ownerRecordConditions`).
 */
const OWNER_PERMISSIONS: ReadonlyArray<readonly [string, string]> = [
  ['parcel', 'read'],
  ['ownership', 'read'],
  ['document', 'create'],
  ['document', 'read'],
  ['document', 'update'],
  ['document', 'delete'],
];

export class OwnerRole1796124000005 implements MigrationInterface {
  name = 'OwnerRole1796124000005';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      UPDATE "roles" SET "name" = 'project-owner'
      WHERE "name" = 'owner' AND "is_system" = true AND "project_id" IS NULL AND "scope" = 'project'`);

    const created = (await q.query(
      `INSERT INTO "roles" ("name", "description", "display_name", "scope", "is_system")
       VALUES ('owner', $1, $2, 'project', true) RETURNING "id"`,
      [
        '┘à╪º┘ä┌⌐ ╪▓┘à█î┘å ╪»╪▒ █î┌⌐ ┘╛╪▒┘ê┌ÿ┘ç╪¢ ┘ü┘é╪╖ ╪¿┘ç ┘à╪»╪º╪▒┌⌐╪î ┘é╪╖╪╣┘çΓÇî┘ç╪º ┘ê ╪│┘ç┘àΓÇî┘ç╪º█î ┘à╪º┘ä┌⌐█î╪¬ ╪«┘ê╪» ╪»╪│╪¬╪▒╪│█î ╪»╪º╪▒╪»',
        '┘à╪º┘ä┌⌐',
      ],
    )) as Array<{ id: string }>;
    await q.query(
      `INSERT INTO "role_permissions" ("role_id", "resource", "action")
       SELECT $1, p.resource, p.action FROM unnest($2::text[], $3::text[]) AS p(resource, action)`,
      [
        created[0].id,
        OWNER_PERMISSIONS.map(([resource]) => resource),
        OWNER_PERMISSIONS.map(([, action]) => action),
      ],
    );
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`
      DELETE FROM "roles"
      WHERE "name" = 'owner' AND "is_system" = true AND "project_id" IS NULL AND "scope" = 'project'`);
    await q.query(`
      UPDATE "roles" SET "name" = 'owner'
      WHERE "name" = 'project-owner' AND "is_system" = true AND "project_id" IS NULL AND "scope" = 'project'`);
  }
}
