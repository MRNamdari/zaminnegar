import { Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { AuditedEntity } from '@/common/base/audited.entity';
import type { User } from '@/modules/users/entities/user.entity';
import { TicketMessageDocument } from './ticket-message-document.entity';
import { Ticket } from './ticket.entity';

/**
 * One message of a ticket, from the owner or from staff. Append-only: never edited, never deleted
 * (`ticket_messages_guard`), and not accepted once the ticket is closed.
 */
@Entity({ name: 'ticket_messages' })
@Index('ix_ticket_messages__ticket_id_created_at', ['ticketId', 'createdAt'])
@Index('ix_ticket_messages__created_by', ['createdById'])
@Check('ck_ticket_messages__content_not_blank', `"content" ~ '\\S'`)
export class TicketMessage extends AuditedEntity {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'pk_ticket_messages' })
  id!: string;

  @Column({ type: 'uuid', name: 'ticket_id' })
  ticketId!: string;

  /** The user account that wrote it: the ticket's owner or a staff member. */
  @Column({ type: 'uuid', name: 'sender_id' })
  senderId!: string;

  @Column({ type: 'text' })
  content!: string;

  @ManyToOne(() => Ticket, (ticket) => ticket.messages, { nullable: false, onDelete: 'RESTRICT', createForeignKeyConstraints: true })
  @JoinColumn({ name: 'ticket_id', referencedColumnName: 'id', foreignKeyConstraintName: 'fk_ticket_messages__ticket_id__tickets' })
  ticket?: Relation<Ticket>;

  @ManyToOne('User', { nullable: false, onDelete: 'RESTRICT', createForeignKeyConstraints: true })
  @JoinColumn({ name: 'sender_id', referencedColumnName: 'id', foreignKeyConstraintName: 'fk_ticket_messages__sender_id__users' })
  sender?: Relation<User>;

  @OneToMany(() => TicketMessageDocument, (attachment) => attachment.message)
  attachments?: Relation<TicketMessageDocument>[];

  /** Not a column: set by the handlers, because the owner's user id is never exposed and a reader must tell sides apart. */
  fromOwner?: boolean;
}
