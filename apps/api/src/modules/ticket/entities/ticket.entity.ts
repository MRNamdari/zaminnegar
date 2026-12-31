import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { AuditedEntity } from '@/common/base/audited.entity';
import { TicketStatus } from '@/common/enums/ticket-status.enum';
import { TicketSubject } from '@/common/enums/ticket-subject.enum';
import { ParcelOwnership } from '@/modules/parcel/entities/parcel-ownership.entity';
import { Project } from '@/modules/project/entities/project.entity';
import { TicketMessage } from './ticket-message.entity';

/**
 * A support request of an owner about one parcel they hold a share in. What the owner wrote is its first message
 * (there is no description column). Never deleted; once `CLOSED` it never changes and takes no messages, and an
 * owner who needs more opens a new ticket. `tickets_guard` (see the Tickets migration) backs this in the database.
 */
@Entity({ name: 'tickets' })
@Index('ix_tickets__owner_id_created_at', ['ownerId', 'createdAt'])
@Index('ix_tickets__status_updated_at', ['status', 'updatedAt'])
@Index('ix_tickets__project_id_parcel_id', ['projectId', 'parcelId'])
@Index('ix_tickets__created_by', ['createdById'])
@Index('uq_tickets__tracking_code', ['trackingCode'], { unique: true })
@Check('ck_tickets__closed_at_iff_closed', `("status" = 'CLOSED') = ("closed_at" IS NOT NULL)`)
@Check('ck_tickets__tracking_code_format', `"tracking_code" ~ '^[0-9]{8}$'`)
export class Ticket extends AuditedEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'pk_tickets' })
  id!: string;

  /** Always the project of the parcel (enforced by the database). */
  @Column({ type: 'uuid', name: 'project_id' })
  projectId!: string;

  @Column({ type: 'uuid', name: 'parcel_id' })
  parcelId!: string;

  /** The owner record (`owners.id`) the ticket is for, not the user account. */
  @Column({ type: 'uuid', name: 'owner_id' })
  ownerId!: string;

  @Column({ type: 'varchar', name: 'tracking_code' })
  trackingCode!: string;

  @Column({ type: 'enum', enum: TicketSubject, enumName: 'ticket_subject' })
  subject!: TicketSubject;

  @Column({type:'varchar', name: 'title'})
  title!: string;

  @Column({ type: 'enum', enum: TicketStatus, enumName: 'ticket_status', default: TicketStatus.OPEN })
  status!: TicketStatus;

  /** Set when, and only when, the status is `CLOSED`. */
  @Column({ type: 'timestamptz', name: 'closed_at', nullable: true })
  closedAt!: Date | null;

  @ManyToOne(() => Project, { nullable: false, onDelete: 'RESTRICT', createForeignKeyConstraints: true })
  @JoinColumn({ name: 'project_id', referencedColumnName: 'id', foreignKeyConstraintName: 'fk_tickets__project_id__projects' })
  project?: Relation<Project>;

  /** The share the ticket is about, by the composite key (parcelId, ownerId): the parcel and the owner come through it. */
  @ManyToOne(() => ParcelOwnership, { nullable: false, onDelete: 'RESTRICT', createForeignKeyConstraints: true })
  @JoinColumn([
    {
      name: 'parcel_id',
      referencedColumnName: 'parcelId',
      foreignKeyConstraintName: 'fk_tickets__parcel_id_owner_id__parcel_ownerships',
    },
    {
      name: 'owner_id',
      referencedColumnName: 'ownerId',
      foreignKeyConstraintName: 'fk_tickets__parcel_id_owner_id__parcel_ownerships',
    },
  ])
  ownership?: Relation<ParcelOwnership>;

  @OneToMany(() => TicketMessage, (message) => message.ticket)
  messages?: Relation<TicketMessage>[];

  /** Not a column: filled by `loadRelationCountAndMap` on listings, which show how long a conversation is, not its text. */
  messageCount?: number;
}
