import { MigrationInterface, QueryRunner } from 'typeorm';

/** Allow one account to use the same value for both phone fields; cross-account uniqueness remains enforced. */
export class OwnerPhoneEquality1796124000011 implements MigrationInterface {
  name = 'OwnerPhoneEquality1796124000011';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE OR REPLACE FUNCTION users_check_phones() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE
        v_first text := LEAST(NEW.phone, NEW.secondary_phone);
        v_second text := GREATEST(NEW.phone, NEW.secondary_phone);
      BEGIN
        IF v_first IS NOT NULL THEN PERFORM pg_advisory_xact_lock(hashtextextended('phone:' || v_first, 0)); END IF;
        IF v_second IS NOT NULL AND v_second <> v_first THEN PERFORM pg_advisory_xact_lock(hashtextextended('phone:' || v_second, 0)); END IF;

        IF NEW.secondary_phone IS NOT NULL
           AND EXISTS (SELECT 1 FROM users WHERE id <> NEW.id AND phone = NEW.secondary_phone) THEN
          RAISE EXCEPTION 'phone number % is already in use', NEW.secondary_phone
            USING ERRCODE = 'unique_violation', CONSTRAINT = 'uq_users__phones';
        END IF;
        IF NEW.phone IS NOT NULL AND EXISTS (SELECT 1 FROM users WHERE id <> NEW.id AND secondary_phone = NEW.phone) THEN
          RAISE EXCEPTION 'phone number % is already in use', NEW.phone
            USING ERRCODE = 'unique_violation', CONSTRAINT = 'uq_users__phones';
        END IF;
        RETURN NEW;
      END $$`);
  }

  async down(q: QueryRunner): Promise<void> {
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
  }
}
