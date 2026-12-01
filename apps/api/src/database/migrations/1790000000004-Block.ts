import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * ASSUMPTION - confirm against `BlockStatus` (block-status.enum.ts), which was not part of the upload. Only
 * 'active' is certain (it is the column default in the entity).
 */
const BLOCK_STATUSES = ['active', 'inactive'];

/**
 * Block domain: `blocks`. A block owns one boundary and lies inside exactly one region of its project.
 *
 *  - `blocks.region_id` is database-owned: `trg_blocks_assign_region` overwrites whatever is written to it with the
 *    region whose boundary contains the block's boundary, or raises check_violation (DETAIL BOUNDARY_NOT_FOUND /
 *    BLOCK_NOT_IN_REGION).
 *  - `resolve_containing_block(region, geometry)`: the block of that region containing the geometry, largest overlap
 *    first. Used by the parcel trigger. VOLATILE for the same reason as `resolve_containing_region`.
 *  - `trg_blocks_recalculate_parcels`: when a block is added or its boundary/project/region changes, its parcels and
 *    the parcels touching its outline are re-touched so they re-derive their block and occupancy.
 */
export class Block1790000000004 implements MigrationInterface {
  name = 'Block1790000000004';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TYPE "public"."block_status" AS ENUM(${BLOCK_STATUSES.map((s) => `'${s}'`).join(', ')})`);

    await q.query(`
      CREATE TABLE "blocks" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "region_id" uuid NOT NULL,
        "boundary_id" uuid NOT NULL,
        "name" character varying(200) NOT NULL,
        "description" text NOT NULL DEFAULT '',
        "status" "public"."block_status" NOT NULL DEFAULT 'active',
        CONSTRAINT "uq_blocks__boundary_id" UNIQUE ("boundary_id"),
        CONSTRAINT "uq_blocks__region_id_name" UNIQUE ("region_id", "name"),
        CONSTRAINT "pk_blocks" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_blocks__project_id" ON "blocks" ("project_id")`);
    await q.query(`CREATE INDEX "ix_blocks__region_id_status" ON "blocks" ("region_id", "status")`);
    await q.query(`
      ALTER TABLE "blocks" ADD CONSTRAINT "fk_blocks__project_id__projects"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "blocks" ADD CONSTRAINT "fk_blocks__region_id__regions"
      FOREIGN KEY ("region_id") REFERENCES "regions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "blocks" ADD CONSTRAINT "fk_blocks__boundary_id__boundaries"
      FOREIGN KEY ("boundary_id") REFERENCES "boundaries"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);

    await q.query(`
      CREATE OR REPLACE FUNCTION resolve_containing_block(p_region_id uuid, p_geom geometry) RETURNS uuid
      LANGUAGE sql VOLATILE AS $$
        SELECT b.id
          FROM blocks b
          JOIN boundaries bb ON bb.id = b.boundary_id
         WHERE b.region_id = p_region_id
           AND bb.geometry && p_geom
           AND COALESCE(ST_Area(ST_Difference(p_geom, bb.geometry)::geography), 0) <= geometry_tolerance_m2()
         ORDER BY ST_Area(ST_Intersection(p_geom, bb.geometry)::geography) DESC, b.id
         LIMIT 1
      $$`);

    await q.query(`
      CREATE OR REPLACE FUNCTION blocks_assign_region() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE
        v_geom geometry;
        v_region uuid;
      BEGIN
        SELECT b.geometry INTO v_geom FROM boundaries b WHERE b.id = NEW.boundary_id;
        IF v_geom IS NULL THEN
          RAISE EXCEPTION 'block "%" has no boundary %', NEW.name, NEW.boundary_id
            USING ERRCODE = 'check_violation', DETAIL = 'BOUNDARY_NOT_FOUND';
        END IF;

        v_region := resolve_containing_region(NEW.project_id, v_geom);
        IF v_region IS NULL THEN
          RAISE EXCEPTION 'block "%" is not inside any region of its project', NEW.name
            USING ERRCODE = 'check_violation', DETAIL = 'BLOCK_NOT_IN_REGION';
        END IF;

        NEW.region_id := v_region;
        RETURN NEW;
      END;
      $$`);
    await q.query(`
      CREATE TRIGGER trg_blocks_assign_region
      BEFORE INSERT OR UPDATE OF boundary_id, project_id, region_id ON blocks
      FOR EACH ROW EXECUTE FUNCTION blocks_assign_region()`);

    await q.query(`
      CREATE OR REPLACE FUNCTION blocks_recalculate_parcels() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE
        v_geom geometry;
      BEGIN
        SELECT b.geometry INTO v_geom FROM boundaries b WHERE b.id = NEW.boundary_id;
        IF NOT FOUND THEN
          RAISE EXCEPTION 'block "%" has no boundary %', NEW.name, NEW.boundary_id
            USING ERRCODE = 'check_violation', DETAIL = 'BOUNDARY_NOT_FOUND';
        END IF;

        UPDATE parcels p
           SET boundary_id = p.boundary_id
          FROM boundaries pb
         WHERE p.project_id = NEW.project_id
           AND pb.id = p.boundary_id
           AND (p.block_id = NEW.id OR pb.geometry && v_geom);
        RETURN NULL;
      END;
      $$`);
    await q.query(`
      CREATE TRIGGER trg_blocks_recalculate_parcels
      AFTER INSERT OR UPDATE OF boundary_id, project_id, region_id ON blocks
      FOR EACH ROW EXECUTE FUNCTION blocks_recalculate_parcels()`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TRIGGER IF EXISTS trg_blocks_recalculate_parcels ON blocks`);
    await q.query(`DROP FUNCTION IF EXISTS blocks_recalculate_parcels()`);
    await q.query(`DROP TRIGGER IF EXISTS trg_blocks_assign_region ON blocks`);
    await q.query(`DROP FUNCTION IF EXISTS blocks_assign_region()`);
    await q.query(`DROP FUNCTION IF EXISTS resolve_containing_block(uuid, geometry)`);
    await q.query(`DROP TABLE "blocks"`);
    await q.query(`DROP TYPE "public"."block_status"`);
  }
}
