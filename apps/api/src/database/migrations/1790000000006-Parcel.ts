import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * ASSUMPTION - confirm against `ParcelStatus` (parcel-status.enum.ts), which was not part of the upload. Only
 * 'active' is certain (it is the column default in the entity).
 */
const PARCEL_STATUSES = ['active', 'inactive'];

/**
 * Parcel domain: `parcels` and the link table `parcel_ownerships` (parcel <-> owner, with the owner's share).
 *
 * `region_id`, `block_id`, `region_occupancy_pct` and `block_occupancy_pct` are database-owned:
 * `trg_parcels_assign_references` overwrites them on every insert and on every update of
 * boundary_id / project_id / region_id / block_id:
 *   - region_id  = the region of the project containing the parcel's boundary (else check_violation,
 *                  DETAIL BOUNDARY_NOT_FOUND / PARCEL_NOT_IN_REGION);
 *   - block_id   = the block of that region containing it, or NULL;
 *   - occupancy  = the parcel's effective area (`manual_area_m2` when set, else `computed_area_m2`, taken from its
 *                  boundary) as a percentage of the region's / block's effective area, capped at 100.
 *                  `block_occupancy_pct` is NULL exactly when `block_id` is NULL (ck_parcels__block_occupancy_pct_iff_block_id).
 * No area is stored on `parcels`: the entity reads it from the boundary through a virtual column.
 *
 * Boundary geometry / manual-area changes reach this trigger through `trg_boundaries_revalidate_references`
 * (boundary migration), and region/block changes through the triggers created in their migrations.
 */
export class Parcel1790000000006 implements MigrationInterface {
  name = 'Parcel1790000000006';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TYPE "public"."parcel_status" AS ENUM(${PARCEL_STATUSES.map((s) => `'${s}'`).join(', ')})`);

    // ---- parcels ---------------------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "parcels" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "region_id" uuid NOT NULL,
        "block_id" uuid,
        "boundary_id" uuid NOT NULL,
        "name" character varying(200) NOT NULL,
        "status" "public"."parcel_status" NOT NULL DEFAULT 'active',
        "region_occupancy_pct" numeric(9, 6) NOT NULL DEFAULT 0,
        "block_occupancy_pct" numeric(9, 6),
        CONSTRAINT "uq_parcels__boundary_id" UNIQUE ("boundary_id"),
        CONSTRAINT "uq_parcels__project_id_name" UNIQUE ("project_id", "name"),
        CONSTRAINT "ck_parcels__region_occupancy_pct_range" CHECK ("region_occupancy_pct" BETWEEN 0 AND 100),
        CONSTRAINT "ck_parcels__block_occupancy_pct_range" CHECK ("block_occupancy_pct" IS NULL OR "block_occupancy_pct" BETWEEN 0 AND 100),
        CONSTRAINT "ck_parcels__block_occupancy_pct_iff_block_id" CHECK (("block_id" IS NULL) = ("block_occupancy_pct" IS NULL)),
        CONSTRAINT "pk_parcels" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_parcels__project_id_status" ON "parcels" ("project_id", "status")`);
    await q.query(`CREATE INDEX "ix_parcels__region_id" ON "parcels" ("region_id")`);
    await q.query(`CREATE INDEX "ix_parcels__block_id" ON "parcels" ("block_id")`);
    await q.query(`
      ALTER TABLE "parcels" ADD CONSTRAINT "fk_parcels__project_id__projects"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "parcels" ADD CONSTRAINT "fk_parcels__region_id__regions"
      FOREIGN KEY ("region_id") REFERENCES "regions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "parcels" ADD CONSTRAINT "fk_parcels__block_id__blocks"
      FOREIGN KEY ("block_id") REFERENCES "blocks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "parcels" ADD CONSTRAINT "fk_parcels__boundary_id__boundaries"
      FOREIGN KEY ("boundary_id") REFERENCES "boundaries"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);

    // ---- parcel_ownerships -----------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "parcel_ownerships" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "parcel_id" uuid NOT NULL,
        "owner_id" uuid NOT NULL,
        "share_pct" numeric(7, 4) NOT NULL,
        CONSTRAINT "ck_parcel_ownerships__share_pct_range" CHECK ("share_pct" > 0 AND "share_pct" <= 100),
        CONSTRAINT "pk_parcel_ownerships" PRIMARY KEY ("parcel_id", "owner_id")
      )`);
    await q.query(`CREATE INDEX "ix_parcel_ownerships__owner_id" ON "parcel_ownerships" ("owner_id")`);
    await q.query(`
      ALTER TABLE "parcel_ownerships" ADD CONSTRAINT "fk_parcel_ownerships__parcel_id__parcels"
      FOREIGN KEY ("parcel_id") REFERENCES "parcels"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "parcel_ownerships" ADD CONSTRAINT "fk_parcel_ownerships__owner_id__owners"
      FOREIGN KEY ("owner_id") REFERENCES "owners"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);

    // ---- database-owned references ---------------------------------------------------------------------------
    await q.query(`
      CREATE OR REPLACE FUNCTION parcels_assign_references() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE
        v_geom geometry;
        v_area double precision;
        v_region uuid;
        v_block uuid;
        v_region_area double precision;
        v_block_area double precision;
      BEGIN
        SELECT b.geometry, COALESCE(b.manual_area_m2, b.computed_area_m2) INTO v_geom, v_area
          FROM boundaries b WHERE b.id = NEW.boundary_id;
        IF v_geom IS NULL THEN
          RAISE EXCEPTION 'parcel "%" has no boundary %', NEW.name, NEW.boundary_id
            USING ERRCODE = 'check_violation', DETAIL = 'BOUNDARY_NOT_FOUND';
        END IF;

        v_region := resolve_containing_region(NEW.project_id, v_geom);
        IF v_region IS NULL THEN
          RAISE EXCEPTION 'parcel "%" is not inside any region of its project', NEW.name
            USING ERRCODE = 'check_violation', DETAIL = 'PARCEL_NOT_IN_REGION';
        END IF;
        v_block := resolve_containing_block(v_region, v_geom);

        SELECT COALESCE(rb.manual_area_m2, rb.computed_area_m2) INTO v_region_area
          FROM regions r JOIN boundaries rb ON rb.id = r.boundary_id WHERE r.id = v_region;

        NEW.region_id := v_region;
        NEW.block_id := v_block;
        NEW.region_occupancy_pct := LEAST(100, COALESCE(v_area / NULLIF(v_region_area, 0) * 100, 0));

        IF v_block IS NULL THEN
          NEW.block_occupancy_pct := NULL;
        ELSE
          SELECT COALESCE(bb.manual_area_m2, bb.computed_area_m2) INTO v_block_area
            FROM blocks b JOIN boundaries bb ON bb.id = b.boundary_id WHERE b.id = v_block;
          NEW.block_occupancy_pct := LEAST(100, COALESCE(v_area / NULLIF(v_block_area, 0) * 100, 0));
        END IF;
        RETURN NEW;
      END;
      $$`);
    await q.query(`
      CREATE TRIGGER trg_parcels_assign_references
      BEFORE INSERT OR UPDATE OF boundary_id, project_id, region_id, block_id ON parcels
      FOR EACH ROW EXECUTE FUNCTION parcels_assign_references()`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TRIGGER IF EXISTS trg_parcels_assign_references ON parcels`);
    await q.query(`DROP FUNCTION IF EXISTS parcels_assign_references()`);
    await q.query(`DROP TABLE "parcel_ownerships"`);
    await q.query(`DROP TABLE "parcels"`);
    await q.query(`DROP TYPE "public"."parcel_status"`);
  }
}
