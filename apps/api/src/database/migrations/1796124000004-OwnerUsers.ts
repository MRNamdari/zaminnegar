import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Owners become users with additional information:
 *   - `owners.user_id` is required and its account is deleted-with: deleting the account deletes its owner records;
 *   - the contact details live on the account only, so `owners.phone` / `owners.email` go (`national_id` stays and
 *     equals the username of the account);
 *   - `owners.date_of_birth` and `owners.father_name` are new, optional;
 *   - `users.otp_login_only` marks the accounts made for owners (code login only);
 *   - the `login` code purpose for the one-time-code sign-in.
 *
 * No backfill: the migration assumes there are no owner records yet (`user_id` NOT NULL fails otherwise). A 10-digit
 * username already satisfies `ck_users__username_format`, so that check is unchanged.
 */
export class OwnerUsers1796124000004 implements MigrationInterface {
  name = 'OwnerUsers1796124000004';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TYPE "public"."otp_purpose" ADD VALUE IF NOT EXISTS 'login'`);

    await q.query(`ALTER TABLE "users" ADD "otp_login_only" boolean NOT NULL DEFAULT false`);

    await q.query(`ALTER TABLE "owners" DROP CONSTRAINT "fk_owners__user_id__users"`);
    await q.query(`DROP INDEX "uq_owners__project_id__user_id"`);
    await q.query(`ALTER TABLE "owners" ALTER COLUMN "user_id" SET NOT NULL`);
    await q.query(`
      ALTER TABLE "owners" ADD CONSTRAINT "fk_owners__user_id__users"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await q.query(`CREATE UNIQUE INDEX "uq_owners__project_id__user_id" ON "owners" ("project_id", "user_id")`);

    await q.query(`ALTER TABLE "owners" DROP COLUMN "phone"`);
    await q.query(`ALTER TABLE "owners" DROP COLUMN "email"`);
    await q.query(`ALTER TABLE "owners" ADD "date_of_birth" date`);
    await q.query(`ALTER TABLE "owners" ADD "father_name" character varying(200)`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "owners" DROP COLUMN "father_name"`);
    await q.query(`ALTER TABLE "owners" DROP COLUMN "date_of_birth"`);
    await q.query(`ALTER TABLE "owners" ADD "email" character varying(320)`);
    await q.query(`ALTER TABLE "owners" ADD "phone" character varying(50)`);

    await q.query(`DROP INDEX "uq_owners__project_id__user_id"`);
    await q.query(`ALTER TABLE "owners" DROP CONSTRAINT "fk_owners__user_id__users"`);
    await q.query(`ALTER TABLE "owners" ALTER COLUMN "user_id" DROP NOT NULL`);
    await q.query(`
      ALTER TABLE "owners" ADD CONSTRAINT "fk_owners__user_id__users"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    await q.query(
      `CREATE UNIQUE INDEX "uq_owners__project_id__user_id" ON "owners" ("project_id", "user_id") WHERE "user_id" IS NOT NULL`,
    );

    await q.query(`ALTER TABLE "users" DROP COLUMN "otp_login_only"`);
    // PostgreSQL cannot drop a value from an enum: the `login` purpose stays.
  }
}
