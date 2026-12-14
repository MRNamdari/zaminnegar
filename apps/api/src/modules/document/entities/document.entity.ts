import {
  Check,
  Column,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { AuditedEntity } from '@/common/base/audited.entity';
import { DocumentStatus } from '@/common/enums/document-status.enum';
import type { IDocument } from '@/common/interfaces/document.interface';
import { ParcelOwnership } from '@/modules/parcel/entities/parcel-ownership.entity';
import { Project } from '@/modules/project/entities/project.entity';
import type { User } from '@/modules/users/entities/user.entity';

/**
 * A file an owner uploaded for one of their shares. Never hard-deleted: "deleting" sets `deletedAt`, and every
 * repository read leaves soft-deleted rows out. The file stays on the file server.
 */
@Entity({ name: 'documents' })
@Index('uq_documents__file_remote_path', ['fileRemotePath'], { unique: true })
@Index('ix_documents__project_id_status', ['projectId', 'status'])
@Index('ix_documents__parcel_id_owner_id', ['parcelId', 'ownerId'])
@Index('ix_documents__reviewed_by', ['reviewedById'])
@Index('ix_documents__created_by', ['createdById'])
@Check('ck_documents__title_not_blank', `btrim("title") <> ''`)
@Check('ck_documents__size_bytes_positive', `"size_bytes" > 0`)
@Check('ck_documents__content_sha256_format', `"content_sha256" ~ '^[0-9a-f]{64}$'`)
@Check('ck_documents__rejection_reason_iff_rejected', `("status" = 'rejected') = ("rejection_reason" IS NOT NULL)`)
@Check('ck_documents__reviewer_iff_not_pending', `("status" = 'pending') = ("reviewed_by" IS NULL AND "reviewed_at" IS NULL)`)
export class Document extends AuditedEntity implements IDocument {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'pk_documents' })
  id!: string;

  @Column({ type: 'uuid', name: 'project_id' })
  projectId!: string;

  @Column({ type: 'uuid', name: 'parcel_id' })
  parcelId!: string;

  @Column({ type: 'uuid', name: 'owner_id' })
  ownerId!: string;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'enum', enum: DocumentStatus, enumName: 'document_status', default: DocumentStatus.pending })
  status!: DocumentStatus;

  @Column({ type: 'varchar', length: 255, name: 'file_name' })
  fileName!: string;

  @Column({ type: 'varchar', length: 100, name: 'mime_type' })
  mimeType!: string;

  @Column({ type: 'int', name: 'size_bytes' })
  sizeBytes!: number;

  /** SHA-256 of the original bytes (hex). Internal: never part of a response. */
  @Column({ type: 'char', length: 64, name: 'content_sha256' })
  contentSha256!: string;

  /** Where the file server keeps the (encrypted) file. Internal: never part of a response. */
  @Column({ type: 'varchar', length: 1024, name: 'file_remote_path' })
  fileRemotePath!: string;

  @Column({ type: 'text', name: 'rejection_reason', nullable: true })
  rejectionReason!: string | null;

  @Column({ type: 'uuid', name: 'reviewed_by', nullable: true })
  reviewedById!: string | null;

  @Column({ type: 'timestamptz', name: 'reviewed_at', nullable: true })
  reviewedAt!: Date | null;

  @DeleteDateColumn({ type: 'timestamptz', name: 'deleted_at', nullable: true })
  deletedAt!: Date | null;

  @ManyToOne(() => Project, { nullable: false, onDelete: 'RESTRICT', createForeignKeyConstraints: true })
  @JoinColumn({ name: 'project_id', referencedColumnName: 'id', foreignKeyConstraintName: 'fk_documents__project_id__projects' })
  project?: Relation<Project>;

  /** The share the document belongs to; reach the parcel and the owner through it. */
  @ManyToOne(() => ParcelOwnership, { nullable: false, onDelete: 'RESTRICT', createForeignKeyConstraints: true })
  @JoinColumn([
    {
      name: 'parcel_id',
      referencedColumnName: 'parcelId',
      foreignKeyConstraintName: 'fk_documents__parcel_id_owner_id__parcel_ownerships',
    },
    {
      name: 'owner_id',
      referencedColumnName: 'ownerId',
      foreignKeyConstraintName: 'fk_documents__parcel_id_owner_id__parcel_ownerships',
    },
  ])
  ownership?: Relation<ParcelOwnership>;

  @ManyToOne('User', { nullable: true, onDelete: 'RESTRICT', createForeignKeyConstraints: true })
  @JoinColumn({ name: 'reviewed_by', referencedColumnName: 'id', foreignKeyConstraintName: 'fk_documents__reviewed_by__users' })
  reviewedBy?: Relation<User> | null;
}
