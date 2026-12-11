import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Relation,
  VirtualColumn,
} from 'typeorm';
import { AuditedEntity } from '@/common/base/audited.entity';
import { IOwner } from '@/common/interfaces/owner.interface';
import { ParcelOwnership } from '@/modules/parcel/entities/parcel-ownership.entity';
import { Project } from '@/modules/project/entities/project.entity';
import { OwnerStatus } from '@/common/enums/owner-status.enum';
import { OwnerType } from '@/common/enums/owner-type.enum';
import { User } from '@/modules/users/entities/user.entity';

@Entity({ name: 'owners' })
@Index('ix_owners__created_by', ['createdById'])
@Index('ix_owners__project_id', ['projectId'])
@Index('ix_owners__project_id_name', ['projectId', 'name'])
@Index('ix_owners__user_id', ['userId'])
@Index('uq_owners__project_id__user_id', ['projectId', 'userId'], {
  unique: true,
})
/**
 * An owner of land in one project. Every owner record belongs to a user account (the username is the national id), so
 * the contact details live on the account and are read from it: `phone`, `email` and `secondPhoneNumber` below are
 * read-only columns that select from `users`. A person that owns land in several projects has one account and one
 * owner record per project.
 */
export class Owner extends AuditedEntity implements IOwner {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'pk_owners',
  })
  id!: string;

  @Column({ type: 'uuid', name: 'project_id' })
  projectId!: string;

  /** The account that signs in as this owner; at most one owner record per project per account. */
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @Column({ type: 'varchar', length: 200, name: 'name' })
  name!: string;

  @Column({ type: 'text', name: 'notes', nullable: true })
  notes?: string | null;

  /** Equal to the username of the account. */
  @Column({ type: 'varchar', name: 'national_id' })
  nationalId!: string;

  /** `YYYY-MM-DD`. */
  @Column({ type: 'date', name: 'date_of_birth', nullable: true })
  dateOfBirth?: string | null;

  @Column({ type: 'varchar', length: 200, name: 'father_name', nullable: true })
  fatherName?: string | null;

  /** The account's primary phone. */
  @VirtualColumn({
    type: 'varchar',
    query: (ownerAlias) =>
      `SELECT "owner_user"."phone" FROM "users" "owner_user" WHERE "owner_user"."id" = ${ownerAlias}."user_id"`,
  })
  phone?: string | null;

  @VirtualColumn({
    type: 'varchar',
    query: (ownerAlias) =>
      `SELECT "owner_user"."email" FROM "users" "owner_user" WHERE "owner_user"."id" = ${ownerAlias}."user_id"`,
  })
  email?: string | null;

  /** The account's second phone. */
  @VirtualColumn({
    type: 'varchar',
    query: (ownerAlias) =>
      `SELECT "owner_user"."secondary_phone" FROM "users" "owner_user" WHERE "owner_user"."id" = ${ownerAlias}."user_id"`,
  })
  secondPhoneNumber?: string | null;

  @Column({ type: 'enum', enum: OwnerStatus })
  status!: OwnerStatus;

  @Column({
    type: 'enum',
    enum: OwnerType,
    default: OwnerType.owner,
  })
  type!: OwnerType;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'user_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'fk_owners__user_id__users',
  })
  user?: Relation<User>;

  @ManyToOne(() => Project, (project) => project.owners, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'project_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'fk_owners__project_id__projects',
  })
  project?: Relation<Project>;

  @OneToMany(() => ParcelOwnership, (ownership) => ownership.owner)
  ownerships?: Relation<ParcelOwnership>[];

  @VirtualColumn({
    type: 'integer',
    query: (ownerAlias) =>
      `SELECT COUNT(DISTINCT "owner_parcel_ownership"."parcel_id")::integer
       FROM "parcel_ownerships" "owner_parcel_ownership"
       WHERE "owner_parcel_ownership"."owner_id" = ${ownerAlias}."id"`,
  })
  parcelsCount!: number;

  @VirtualColumn({
    type: 'double precision',
    query: (ownerAlias) =>
      `SELECT COALESCE(SUM("owner_parcel_ownership"."share_pct" * COALESCE("owner_parcel_boundary"."manual_area_m2", "owner_parcel_boundary"."computed_area_m2") / 100), 0)
       FROM "parcel_ownerships" "owner_parcel_ownership"
       INNER JOIN "parcels" "owner_parcel" ON "owner_parcel"."id" = "owner_parcel_ownership"."parcel_id"
       INNER JOIN "boundaries" "owner_parcel_boundary" ON "owner_parcel_boundary"."id" = "owner_parcel"."boundary_id"
       WHERE "owner_parcel_ownership"."owner_id" = ${ownerAlias}."id"`,
  })
  totalArea!: number;
}
