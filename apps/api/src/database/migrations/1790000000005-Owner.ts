import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Owner domain: `owners`, the people/entities that hold shares of parcels (the link table `parcel_ownerships` belongs
 * to the parcel domain and is created there).
 *
 * `owners.type` intentionally has DEFAULT 'owner'. Keep this in sync with the entity metadata; otherwise
 * TypeORM will generate a migration that changes the column default.
 */
export class Owner1790000000005 implements MigrationInterface {
  name = 'Owner1790000000005';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TYPE "public"."owners_status_enum" AS ENUM('active', 'inactive', 'pending')`);
    await q.query(`CREATE TYPE "public"."owners_type_enum" AS ENUM('representative', 'heir', 'owner')`);

    await q.query(`
      CREATE TABLE "owners" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "name" character varying(200) NOT NULL,
        "phone" character varying(50),
        "email" character varying(320),
        "notes" text,
        "national_id" character varying NOT NULL,
        "status" "public"."owners_status_enum" NOT NULL,
        "type" "public"."owners_type_enum" NOT NULL DEFAULT 'owner',
        CONSTRAINT "pk_owners" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_owners__project_id" ON "owners" ("project_id")`);
    await q.query(`CREATE INDEX "ix_owners__project_id_name" ON "owners" ("project_id", "name")`);
    await q.query(`
      ALTER TABLE "owners" ADD CONSTRAINT "fk_owners__project_id__projects"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "owners"`);
    await q.query(`DROP TYPE "public"."owners_type_enum"`);
    await q.query(`DROP TYPE "public"."owners_status_enum"`);
  }
}
