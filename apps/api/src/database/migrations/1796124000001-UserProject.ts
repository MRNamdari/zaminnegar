import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserProject1796124000001 implements MigrationInterface {
  name = 'UserProject1796124000001';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "users" ADD "project_id" uuid`);
    await q.query(
      `CREATE INDEX "ix_users__project_id" ON "users" ("project_id")`,
    );
    await q.query(`
      ALTER TABLE "users" ADD CONSTRAINT "fk_users__project_id__projects"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE "users" DROP CONSTRAINT "fk_users__project_id__projects"`,
    );
    await q.query(`DROP INDEX "ix_users__project_id"`);
    await q.query(`ALTER TABLE "users" DROP COLUMN "project_id"`);
  }
}
