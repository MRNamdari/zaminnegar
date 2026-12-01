import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * ASSUMPTION - confirm against `RegionStatus` (region-status.enum.ts), which was not part of the upload. Only
 * 'active' is certain (it is the column default in the entity).
 */
const REGION_STATUSES = ['active', 'inactive'];

/**
 * Region domain: `regions`. A region owns one boundary and has no area or geometry of its own.
 *
 *  - `resolve_containing_region(project, geometry)`: the region of the project whose boundary contains the geometry
 *    (tolerating `geometry_tolerance_m2()`), largest overlap first. Used by the block and parcel triggers.
 *    VOLATILE on purpose: it is called from triggers fired by cascading UPDATEs and must see rows those just wrote.
 *  - `trg_regions_recalculate_references`: when a region is added or its boundary/project changes, its blocks and
 *    parcels (and those whose boundary touches the new outline) are re-touched so they re-derive their region/block.
 */
export class Region1790000000003 implements MigrationInterface {
  name = 'Region1790000000003';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TYPE "public"."region_status" AS ENUM(${REGION_STATUSES.map((s) => `'${s}'`).join(', ')})`);

    await q.query(`
      CREATE TABLE "regions" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "boundary_id" uuid NOT NULL,
        "name" character varying(200) NOT NULL,
        "description" text NOT NULL DEFAULT '',
        "status" "public"."region_status" NOT NULL DEFAULT 'active',
        CONSTRAINT "uq_regions__boundary_id" UNIQUE ("boundary_id"),
        CONSTRAINT "uq_regions__project_id_name" UNIQUE ("project_id", "name"),
        CONSTRAINT "pk_regions" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_regions__project_id_status" ON "regions" ("project_id", "status")`);
    await q.query(`
      ALTER TABLE "regions" ADD CONSTRAINT "fk_regions__project_id__projects"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "regions" ADD CONSTRAINT "fk_regions__boundary_id__boundaries"
      FOREIGN KEY ("boundary_id") REFERENCES "boundaries"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);

    await q.query(`
      CREATE OR REPLACE FUNCTION resolve_containing_region(p_project_id uuid, p_geom geometry) RETURNS uuid
      LANGUAGE sql VOLATILE AS $$
        SELECT r.id
          FROM regions r
          JOIN boundaries rb ON rb.id = r.boundary_id
         WHERE r.project_id = p_project_id
           AND rb.geometry && p_geom
           AND COALESCE(ST_Area(ST_Difference(p_geom, rb.geometry)::geography), 0) <= geometry_tolerance_m2()
         ORDER BY ST_Area(ST_Intersection(p_geom, rb.geometry)::geography) DESC, r.id
         LIMIT 1
      $$`);

    await q.query(`
      CREATE OR REPLACE FUNCTION regions_recalculate_references() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE
        v_geom geometry;
      BEGIN
        SELECT b.geometry INTO v_geom FROM boundaries b WHERE b.id = NEW.boundary_id;
        IF NOT FOUND THEN
          RAISE EXCEPTION 'region "%" has no boundary %', NEW.name, NEW.boundary_id
            USING ERRCODE = 'check_violation', DETAIL = 'BOUNDARY_NOT_FOUND';
        END IF;

        UPDATE blocks b
           SET boundary_id = b.boundary_id
          FROM boundaries bb
         WHERE b.project_id = NEW.project_id
           AND bb.id = b.boundary_id
           AND (b.region_id = NEW.id OR bb.geometry && v_geom);

        UPDATE parcels p
           SET boundary_id = p.boundary_id
          FROM boundaries pb
         WHERE p.project_id = NEW.project_id
           AND pb.id = p.boundary_id
           AND (p.region_id = NEW.id OR pb.geometry && v_geom);
        RETURN NULL;
      END;
      $$`);
    await q.query(`
      CREATE TRIGGER trg_regions_recalculate_references
      AFTER INSERT OR UPDATE OF boundary_id, project_id ON regions
      FOR EACH ROW EXECUTE FUNCTION regions_recalculate_references()`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TRIGGER IF EXISTS trg_regions_recalculate_references ON regions`);
    await q.query(`DROP FUNCTION IF EXISTS regions_recalculate_references()`);
    await q.query(`DROP FUNCTION IF EXISTS resolve_containing_region(uuid, geometry)`);
    await q.query(`DROP TABLE "regions"`);
    await q.query(`DROP TYPE "public"."region_status"`);
  }
}
