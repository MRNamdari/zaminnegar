import type { MigrationInterface, QueryRunner } from 'typeorm';
import { generateTrackingCode } from '../../modules/ticket/utils/tracking-code';

export class TicketTrackingCode1796124000012 implements MigrationInterface {
  name = 'TicketTrackingCode1796124000012';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE "tickets" ADD "tracking_code" character varying`,
    );
    await q.query(`LOCK TABLE "tickets" IN ACCESS EXCLUSIVE MODE`);

    const tickets: { id: string }[] = await q.query(
      `SELECT "id" FROM "tickets" ORDER BY "id"`,
    );
    const generated = new Set<string>();
    for (const ticket of tickets) {
      let trackingCode = generateTrackingCode();
      while (generated.has(trackingCode)) trackingCode = generateTrackingCode();
      generated.add(trackingCode);
      await q.query(
        `UPDATE "tickets" SET "tracking_code" = $1 WHERE "id" = $2`,
        [trackingCode, ticket.id],
      );
    }

    await q.query(
      `ALTER TABLE "tickets" ALTER COLUMN "tracking_code" SET NOT NULL`,
    );
    await q.query(`
      ALTER TABLE "tickets"
        ADD CONSTRAINT "ck_tickets__tracking_code_format" CHECK ("tracking_code" ~ '^[0-9]{8}$')`);
    await q.query(
      `CREATE UNIQUE INDEX "uq_tickets__tracking_code" ON "tickets" ("tracking_code")`,
    );
    await q.query(`
      CREATE FUNCTION ticket_tracking_code_guard() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF NEW.tracking_code IS DISTINCT FROM OLD.tracking_code THEN
          RAISE EXCEPTION 'ticket tracking codes cannot change'
            USING ERRCODE = 'check_violation', DETAIL = 'TICKET_TRACKING_CODE_IMMUTABLE';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_tickets_tracking_code_guard
      BEFORE UPDATE ON tickets
      FOR EACH ROW EXECUTE FUNCTION ticket_tracking_code_guard()`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(
      `DROP TRIGGER "trg_tickets_tracking_code_guard" ON "tickets"`,
    );
    await q.query(`DROP FUNCTION "ticket_tracking_code_guard"()`);
    await q.query(
      `ALTER TABLE "tickets" DROP CONSTRAINT "ck_tickets__tracking_code_format"`,
    );
    await q.query(`DROP INDEX "uq_tickets__tracking_code"`);
    await q.query(`ALTER TABLE "tickets" DROP COLUMN "tracking_code"`);
  }
}
