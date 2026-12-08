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
import { TimestampedEntity } from '@/common/base/timestamped.entity';
import { IOwner } from '@/common/interfaces/owner.interface';
import { ParcelOwnership } from '@/modules/parcel/entities/parcel-ownership.entity';
import { Project } from '@/modules/project/entities/project.entity';
import { OwnerStatus } from '@/common/enums/owner-status.enum';
import { OwnerType } from '@/common/enums/owner-type.enum';

@Entity({ name: 'owners' })
@Index('ix_owners__project_id', ['projectId'])
@Index('ix_owners__project_id_name', ['projectId', 'name'])
@Index('ix_owners__user_id', ['userId'])
@Index('uq_owners__project_id__user_id', ['projectId', 'userId'], {
  unique: true,
  where: '"user_id" IS NOT NULL',
})
export class Owner extends TimestampedEntity implements IOwner {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'pk_owners',
  })
  id!: string;

  @Column({ type: 'uuid', name: 'project_id' })
  projectId!: string;

  /**
   * The account that signs in as this owner. Set only by staff invitation after the phone on record proved itself
   * (see the owner portal flow); at most one owner record per project per account.
   */
  @Column({ type: 'uuid', name: 'user_id', nullable: true })
  userId?: string | null;

  @Column({ type: 'varchar', length: 200, name: 'name' })
  name!: string;

  @Column({ type: 'varchar', length: 50, name: 'phone', nullable: true })
  phone?: string | null;

  @Column({ type: 'varchar', length: 320, name: 'email', nullable: true })
  email?: string | null;

  @Column({ type: 'text', name: 'notes', nullable: true })
  notes?: string | null;

  @Column({ type: 'varchar', name: 'national_id' })
  nationalId!: string;

  @Column({ type: 'enum', enum: OwnerStatus })
  status!: OwnerStatus;

  @Column({
    type: 'enum',
    enum: OwnerType,
    default: OwnerType.owner,
  })
  type!: OwnerType;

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
