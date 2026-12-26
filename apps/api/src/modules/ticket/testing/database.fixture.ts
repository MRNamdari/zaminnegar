import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';

/**
 * Shared by the specs that run against a real PostgreSQL with every migration applied (see `ticket.database.spec.ts`).
 * `npm test` runs every `*.spec.ts`, and these specs write rows, so they never run by accident: they need
 * `RUN_DATABASE_SPECS=true` as well as the `DATABASE_*` variables of `data-source.ts`. The role must be allowed to change
 * `session_replication_role` (a superuser): the fixtures insert parcels and documents without building regions,
 * boundaries and files around them. They only add rows with fresh ids and clean nothing up: use a scratch database.
 */
const env = process.env;
export const databaseEnabled =
  env.RUN_DATABASE_SPECS === 'true' && Boolean(env.DATABASE_HOST && env.DATABASE_USERNAME && env.DATABASE_PASSWORD && env.DATABASE_NAME);
/** Why the database specs are skipped (shown by the test runner). */
export const databaseSkipReason = 'set RUN_DATABASE_SPECS=true and the DATABASE_* variables (use a scratch database: these specs write rows)';
export const databaseConfig = {
  host: env.DATABASE_HOST,
  port: env.DATABASE_PORT ? Number(env.DATABASE_PORT) : 5432,
  user: env.DATABASE_USERNAME,
  password: env.DATABASE_PASSWORD,
  database: env.DATABASE_NAME,
};

export const uid = (): string => randomUUID();
export const tag = (): string => uid().replace(/-/g, '').slice(0, 12);

/** Fresh ids of one fixture world. */
export function makeIds() {
  return {
    project1: uid(),
    project2: uid(),
    ownerUser: uid(),
    staffUser: uid(),
    otherUser: uid(),
    parcelA: uid(), // project 1, held by owner1 and owner2
    parcelB: uid(), // project 1, held by owner2 only
    parcelC: uid(), // project 2, held by owner3
    owner1: uid(), // the account `ownerUser` in project 1
    owner2: uid(), // the account `otherUser` in project 1
    owner3: uid(), // the account `ownerUser` in project 2
    doc: { ownerUpload: uid(), staffUpload: uid(), otherParcel: uid(), deleted: uid(), noCreator: uid() },
  };
}
export type Ids = ReturnType<typeof makeIds>;

/** Users, projects, owners, parcels, shares and documents, inserted with triggers and foreign keys off for the duration. */
export async function seedWorld(pool: Pool, ids: Ids): Promise<void> {
  const { project1, project2, ownerUser, staffUser, otherUser, parcelA, parcelB, parcelC, owner1, owner2, owner3, doc } = ids;
  const c = await pool.connect();
  try {
    await c.query(`SET session_replication_role = replica`);
    for (const [userId, name] of [
      [ownerUser, 'owner'],
      [staffUser, 'staff'],
      [otherUser, 'other'],
    ] as const) {
      await c.query(`INSERT INTO users (id, username) VALUES ($1, $2)`, [userId, `t_${name}_${tag()}`]);
    }
    for (const projectId of [project1, project2]) await c.query(`INSERT INTO projects (id, name) VALUES ($1, $2)`, [projectId, `p_${tag()}`]);
    for (const [ownerId, projectId, userId] of [
      [owner1, project1, ownerUser],
      [owner2, project1, otherUser],
      [owner3, project2, ownerUser],
    ]) {
      await c.query(`INSERT INTO owners (id, project_id, name, national_id, status, user_id) VALUES ($1, $2, 'n', $3, 'active', $4)`, [
        ownerId,
        projectId,
        tag(),
        userId,
      ]);
    }
    for (const [parcel, projectId] of [
      [parcelA, project1],
      [parcelB, project1],
      [parcelC, project2],
    ]) {
      await c.query(`INSERT INTO parcels (id, project_id, region_id, boundary_id, name) VALUES ($1, $2, $3, $4, $5)`, [
        parcel,
        projectId,
        uid(),
        uid(),
        `parcel_${tag()}`,
      ]);
    }
    for (const [parcel, ownerId] of [
      [parcelA, owner1],
      [parcelA, owner2],
      [parcelB, owner2],
      [parcelC, owner3],
    ]) {
      await c.query(`INSERT INTO parcel_ownerships (parcel_id, owner_id, share_pct) VALUES ($1, $2, 25)`, [parcel, ownerId]);
    }
    const document = (documentId: string, parcel: string, ownerId: string, creator: string | null, deleted = false) =>
      c.query(
        `INSERT INTO documents (id, project_id, parcel_id, owner_id, title, file_name, mime_type, size_bytes, content_sha256, file_remote_path, created_by, deleted_at)
         VALUES ($1, $2, $3, $4, 'Deed', 'deed.pdf', 'application/pdf', 1, repeat('a', 64), $5, $6, $7)`,
        [documentId, project1, parcel, ownerId, `/files/${documentId}`, creator, deleted ? new Date() : null],
      );
    await document(doc.ownerUpload, parcelA, owner1, ownerUser);
    await document(doc.staffUpload, parcelA, owner1, staffUser);
    await document(doc.otherParcel, parcelB, owner2, ownerUser);
    await document(doc.deleted, parcelA, owner1, ownerUser, true);
    await document(doc.noCreator, parcelA, owner1, null);
    await c.query(`SET session_replication_role = origin`);
  } finally {
    c.release();
  }
}
