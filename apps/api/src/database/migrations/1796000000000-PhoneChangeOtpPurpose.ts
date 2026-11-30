import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * One-time codes for changing the phone number of an existing account (`otp_challenges.purpose = 'phone_change'`).
 * The new value is only used after this migration has committed, which PostgreSQL requires of `ADD VALUE`.
 */
export class PhoneChangeOtpPurpose1796000000000 implements MigrationInterface {
  name = 'PhoneChangeOtpPurpose1796000000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TYPE "public"."otp_purpose" ADD VALUE IF NOT EXISTS 'phone_change'`);
  }

  /** PostgreSQL cannot drop an enum value: the type is rebuilt and the challenges that used it are deleted. */
  async down(q: QueryRunner): Promise<void> {
    await q.query(`DELETE FROM "otp_challenges" WHERE "purpose" = 'phone_change'`);
    await q.query(`ALTER TYPE "public"."otp_purpose" RENAME TO "otp_purpose_old"`);
    await q.query(`CREATE TYPE "public"."otp_purpose" AS ENUM('registration', 'password_reset')`);
    await q.query(
      `ALTER TABLE "otp_challenges" ALTER COLUMN "purpose" TYPE "public"."otp_purpose" USING "purpose"::text::"public"."otp_purpose"`,
    );
    await q.query(`DROP TYPE "public"."otp_purpose_old"`);
  }
}
