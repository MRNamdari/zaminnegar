import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * An optional second phone number per account (`users.secondary_phone`), set only after it was verified.
 *
 * No number may be held twice, in either column. The unique index covers the second column; what no index can cover
 * (second vs. primary, primary vs. second, and a number equal to the account's own other number) is enforced by the
 * `users_check_phones` trigger, which raises a unique violation. It takes an advisory lock per number first, so two
 * concurrent transactions that involve the same number cannot both pass the check.
 *
 * The new `otp_purpose` value is only used after this migration has committed, which PostgreSQL requires of `ADD VALUE`.
 */
export class SecondaryPhone1796100000000 implements MigrationInterface {
  name = 'SecondaryPhone1796100000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "users" ADD COLUMN "secondary_phone" varchar(13)`);
    await q.query(
      `ALTER TABLE "users" ADD CONSTRAINT "ck_users__secondary_phone_format" CHECK ("secondary_phone" IS NULL OR "secondary_phone" ~ '^\\+989[0-9]{9}$')`,
    );
    await q.query(`CREATE UNIQUE INDEX "uq_users__secondary_phone" ON "users" ("secondary_phone")`);
    await q.query(`ALTER TYPE "public"."otp_purpose" ADD VALUE IF NOT EXISTS 'secondary_phone_change'`);

    await q.query(`
      CREATE OR REPLACE FUNCTION users_check_phones() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE
        v_first text := LEAST(NEW.phone, NEW.secondary_phone);
        v_second text := GREATEST(NEW.phone, NEW.secondary_phone);
      BEGIN
        -- Always in the same order, so that transactions that swap numbers cannot deadlock.
        IF v_first IS NOT NULL THEN PERFORM pg_advisory_xact_lock(hashtextextended('phone:' || v_first, 0)); END IF;
        IF v_second IS NOT NULL AND v_second <> v_first THEN PERFORM pg_advisory_xact_lock(hashtextextended('phone:' || v_second, 0)); END IF;

        IF NEW.secondary_phone IS NOT NULL AND (
             NEW.secondary_phone = NEW.phone
             OR EXISTS (SELECT 1 FROM users WHERE id <> NEW.id AND phone = NEW.secondary_phone)) THEN
          RAISE EXCEPTION 'phone number % is already in use', NEW.secondary_phone
            USING ERRCODE = 'unique_violation', CONSTRAINT = 'uq_users__phones';
        END IF;
        IF NEW.phone IS NOT NULL AND EXISTS (SELECT 1 FROM users WHERE id <> NEW.id AND secondary_phone = NEW.phone) THEN
          RAISE EXCEPTION 'phone number % is already in use', NEW.phone
            USING ERRCODE = 'unique_violation', CONSTRAINT = 'uq_users__phones';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_users_check_phones BEFORE INSERT OR UPDATE OF phone, secondary_phone ON users
      FOR EACH ROW EXECUTE FUNCTION users_check_phones()`);
  }

  /** PostgreSQL cannot drop an enum value: the type is rebuilt and the challenges that used it are deleted. */
  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TRIGGER "trg_users_check_phones" ON "users"`);
    await q.query(`DROP FUNCTION "users_check_phones"()`);
    await q.query(`DROP INDEX "public"."uq_users__secondary_phone"`);
    await q.query(`ALTER TABLE "users" DROP CONSTRAINT "ck_users__secondary_phone_format"`);
    await q.query(`ALTER TABLE "users" DROP COLUMN "secondary_phone"`);

    await q.query(`DELETE FROM "otp_challenges" WHERE "purpose" = 'secondary_phone_change'`);
    await q.query(`ALTER TYPE "public"."otp_purpose" RENAME TO "otp_purpose_old"`);
    await q.query(`CREATE TYPE "public"."otp_purpose" AS ENUM('registration', 'password_reset', 'phone_change')`);
    await q.query(
      `ALTER TABLE "otp_challenges" ALTER COLUMN "purpose" TYPE "public"."otp_purpose" USING "purpose"::text::"public"."otp_purpose"`,
    );
    await q.query(`DROP TYPE "public"."otp_purpose_old"`);
  }
}
