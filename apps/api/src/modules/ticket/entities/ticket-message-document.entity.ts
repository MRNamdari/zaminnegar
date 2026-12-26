import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation, Unique } from 'typeorm';
import { Document } from '@/modules/document/entities/document.entity';
import { TicketMessage } from './ticket-message.entity';

/**
 * A document attached to a message: the link only. The document is an ordinary `documents` row (its file, review and
 * soft deletion are untouched); `ticket_message_documents_guard` checks that it belongs to the ticket's project,
 * parcel and owner and was uploaded by the sender.
 */
@Entity({ name: 'ticket_message_documents' })
@Unique('uq_ticket_message_documents__message_id_document_id', ['messageId', 'documentId'])
@Index('ix_ticket_message_documents__document_id', ['documentId'])
export class TicketMessageDocument {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'pk_ticket_message_documents' })
  id!: string;

  @Column({ type: 'uuid', name: 'message_id' })
  messageId!: string;

  @Column({ type: 'uuid', name: 'document_id' })
  documentId!: string;

  @ManyToOne(() => TicketMessage, (message) => message.attachments, { nullable: false, onDelete: 'RESTRICT', createForeignKeyConstraints: true })
  @JoinColumn({
    name: 'message_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'fk_ticket_message_documents__message_id__ticket_messages',
  })
  message?: Relation<TicketMessage>;

  @ManyToOne(() => Document, { nullable: false, onDelete: 'RESTRICT', createForeignKeyConstraints: true })
  @JoinColumn({
    name: 'document_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'fk_ticket_message_documents__document_id__documents',
  })
  document?: Relation<Document>;
}
