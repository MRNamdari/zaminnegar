import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Project domain: `projects`, the tenant every other table hangs off.
 *
 * Baseline of the final schema (squashed from the previous migration history).
 */
export class Project1790000000001 implements MigrationInterface {
  name = 'Project1790000000001';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE "projects" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(200) NOT NULL,
        "description" text NOT NULL DEFAULT '',
        CONSTRAINT "uq_projects__name" UNIQUE ("name"),
        CONSTRAINT "pk_projects" PRIMARY KEY ("id")
      )`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "projects"`);
  }
}
