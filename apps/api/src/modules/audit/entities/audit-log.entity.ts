import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, VirtualColumn } from 'typeorm';
import { AuditAction } from '../../../common/enums/audit-action.enum';

/**
 * One change made to one record: written by database triggers in the transaction of the change itself, append-only
 * (the database refuses to update or delete rows), and never written through this entity.
 *
 * `changes` holds, per changed column, `{ old, new }` (inserts have only `new`, deletes only `old`). Columns that hold
 * secrets are shown as `[redacted]`, geometries as an `md5:` fingerprint, and bookkeeping columns are left out.
 * `projectId` is the project the record belongs to, when it belongs to one; it has no foreign key, so the entry
 * outlives the project. `actorId` is null for changes that nobody made through the API (migrations, bootstrap).
 */
@Entity({ name: 'audit_logs' })
@Index('ix_audit_logs__project_id__created_at', ['projectId', 'createdAt'])
@Index('ix_audit_logs__table_name__record_id', ['tableName', 'recordId'])
@Index('ix_audit_logs__actor_id__created_at', ['actorId', 'createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid', { name: 'id', primaryKeyConstraintName: 'pk_audit_logs' })
  id!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt!: Date;

  @Column({ type: 'uuid', name: 'actor_id', nullable: true })
  actorId!: string | null;

  @VirtualColumn({
    type: 'varchar',
    query: (alias) => `SELECT "actor"."username" FROM "users" "actor" WHERE "actor"."id" = ${alias}."actor_id"`,
  })
  actorUsername!: string | null;

  @Column({ type: 'enum', enum: AuditAction, enumName: 'audit_action', name: 'action' })
  action!: AuditAction;

  @Column({ type: 'varchar', name: 'table_name' })
  tableName!: string;

  /** The id of the record; for a record with a composite key, its parts joined by `:`. */
  @Column({ type: 'varchar', name: 'record_id' })
  recordId!: string;

  @Column({ type: 'uuid', name: 'project_id', nullable: true })
  projectId!: string | null;

  @Column({ type: 'jsonb', name: 'changes' })
  changes!: Record<string, { old?: unknown; new?: unknown }>;

  @Column({ type: 'uuid', name: 'session_id', nullable: true })
  sessionId!: string | null;

  @Column({ type: 'varchar', name: 'ip', nullable: true })
  ip!: string | null;

  @Column({ type: 'varchar', name: 'user_agent', nullable: true })
  userAgent!: string | null;

  @Column({ type: 'varchar', name: 'request_id', nullable: true })
  requestId!: string | null;
}
