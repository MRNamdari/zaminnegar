import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixOwnerPermission1796124000010 implements MigrationInterface {
  name = 'FixOwnerPermission1796124000010';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `INSERT INTO "public"."role_permissions" VALUES((SELECT id from "public"."roles" r WHERE r.name = 'owner' LIMIT 1), 'owner', 'read', 'own') ON CONFLICT DO NOTHING`,
    );
  }

  async down(q: QueryRunner): Promise<void> {}
}
