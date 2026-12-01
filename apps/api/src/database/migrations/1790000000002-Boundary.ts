import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Boundary domain: `boundaries`, the single owner of every geometry and every area. Regions, blocks and parcels each
 * point at exactly one boundary and store no geometry or area of their own.
 *
 *  - `computed_area_m2` is a STORED generated column (geodesic area of `geometry`); `manual_area_m2` is an optional
 *    user-assigned area. The effective area is `COALESCE(manual_area_m2, computed_area_m2)`.
 *  - `geometry_tolerance_m2()` is the 1 m² slack used by "contains" checks (see geometry.constants.ts).
 *  - Two AFTER UPDATE triggers propagate a change of `geometry` / `manual_area_m2` to the dependants. They are attached
 *    to this table, so they live here, but their function bodies touch `regions`, `blocks` and `parcels`, which are
 *    created by the migrations that follow. PL/pgSQL resolves those names when the trigger fires, not when it is
 *    created, so this is fine; it also means no boundary may be updated before the later migrations have run.
 *
 *      trg_boundaries_refresh_feature_area   -> re-touches the region/block owning the boundary, which fires the row
 *                                               triggers of regions/blocks (re-derive references and parcels);
 *      trg_boundaries_revalidate_references  -> re-touches the parcel owning the boundary. Triggers of one event fire
 *                                               alphabetically, so this one runs second.
 *
 * Requires the PostGIS extension (created here if the role may; it is never dropped by `down`).
 */
export class Boundary1790000000002 implements MigrationInterface {
  name = 'Boundary1790000000002';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE EXTENSION IF NOT EXISTS postgis`);

    await q.query(`
      CREATE OR REPLACE FUNCTION geometry_tolerance_m2() RETURNS double precision
      LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$ SELECT 1::double precision $$`);

    await q.query(`
      CREATE TABLE "boundaries" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "name" character varying(200) NOT NULL,
        "geometry" geometry(MultiPolygon, 4326) NOT NULL,
        "computed_area_m2" double precision GENERATED ALWAYS AS (ST_Area(geometry::geography)) STORED NOT NULL,
        "manual_area_m2" double precision,
        CONSTRAINT "ck_boundaries__computed_area_m2_non_negative" CHECK ("computed_area_m2" >= 0),
        CONSTRAINT "ck_boundaries__manual_area_m2_non_negative" CHECK ("manual_area_m2" IS NULL OR "manual_area_m2" >= 0),
        CONSTRAINT "pk_boundaries" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_boundaries__project_id" ON "boundaries" ("project_id")`);
    await q.query(`CREATE INDEX "ix_boundaries__geometry" ON "boundaries" USING GiST ("geometry")`);
    await q.query(`
      ALTER TABLE "boundaries" ADD CONSTRAINT "fk_boundaries__project_id__projects"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);

    // TypeORM keeps the expression of a generated column in `typeorm_metadata`; without this row the next
    // `migration:generate` would propose dropping and re-adding `computed_area_m2`.
    await q.query(`
      CREATE TABLE IF NOT EXISTS "typeorm_metadata" (
        "type" character varying NOT NULL,
        "database" character varying,
        "schema" character varying,
        "table" character varying,
        "name" character varying,
        "value" text
      )`);
    await q.query(`
      INSERT INTO "typeorm_metadata" ("database", "schema", "table", "type", "name", "value")
      VALUES (current_database(), current_schema(), 'boundaries', 'GENERATED_COLUMN', 'computed_area_m2', 'ST_Area(geometry::geography)')`);

    // ---- propagation of boundary changes -------------------------------------------------------------------------
    await q.query(`
      CREATE OR REPLACE FUNCTION boundaries_refresh_feature_area() RETURNS trigger AS $$
      BEGIN
        -- Re-assigning boundary_id fires the BEFORE/AFTER row triggers of regions and blocks.
        UPDATE regions SET boundary_id = boundary_id WHERE boundary_id = NEW.id;
        UPDATE blocks  SET boundary_id = boundary_id WHERE boundary_id = NEW.id;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql`);
    await q.query(`
      CREATE TRIGGER trg_boundaries_refresh_feature_area
      AFTER UPDATE OF geometry, manual_area_m2 ON boundaries
      FOR EACH ROW
      WHEN (OLD.geometry IS DISTINCT FROM NEW.geometry OR OLD.manual_area_m2 IS DISTINCT FROM NEW.manual_area_m2)
      EXECUTE FUNCTION boundaries_refresh_feature_area()`);

    await q.query(`
      CREATE OR REPLACE FUNCTION boundaries_revalidate_parcels() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        UPDATE parcels SET boundary_id = boundary_id WHERE boundary_id = NEW.id;
        RETURN NULL;
      END;
      $$`);
    await q.query(`
      CREATE TRIGGER trg_boundaries_revalidate_references
      AFTER UPDATE OF geometry, manual_area_m2 ON boundaries
      FOR EACH ROW
      WHEN (OLD.geometry IS DISTINCT FROM NEW.geometry OR OLD.manual_area_m2 IS DISTINCT FROM NEW.manual_area_m2)
      EXECUTE FUNCTION boundaries_revalidate_parcels()`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TRIGGER IF EXISTS trg_boundaries_revalidate_references ON boundaries`);
    await q.query(`DROP FUNCTION IF EXISTS boundaries_revalidate_parcels()`);
    await q.query(`DROP TRIGGER IF EXISTS trg_boundaries_refresh_feature_area ON boundaries`);
    await q.query(`DROP FUNCTION IF EXISTS boundaries_refresh_feature_area()`);
    await q.query(`
      DO $$
      BEGIN
        IF to_regclass('typeorm_metadata') IS NOT NULL THEN
          DELETE FROM typeorm_metadata WHERE type = 'GENERATED_COLUMN' AND "table" = 'boundaries';
        END IF;
      END
      $$`);
    await q.query(`DROP TABLE "boundaries"`);
    await q.query(`DROP FUNCTION IF EXISTS geometry_tolerance_m2()`);
    // The postgis extension is kept: it may predate this migration.
  }
}
