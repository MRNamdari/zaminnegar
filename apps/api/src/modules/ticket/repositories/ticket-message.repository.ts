import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { BaseRepository } from '@/common/base/base.repository';
import { paginate, PaginatedResult } from '@/common/utils/paginate';
import type { Document } from '../../document/entities/document.entity';
import { TicketMessageDocument } from '../entities/ticket-message-document.entity';
import { TicketMessage } from '../entities/ticket-message.entity';

@Injectable()
export class TicketMessageRepository extends BaseRepository<TicketMessage> {
  constructor(@InjectRepository(TicketMessage) repository: Repository<TicketMessage>) {
    super(repository);
  }

  /** Links the documents to the message, in the transaction of `manager`. The links come back with their `document`. */
  async attach(messageId: string, documents: readonly Document[], manager: EntityManager): Promise<TicketMessageDocument[]> {
    if (documents.length === 0) return [];
    const links = await manager.getRepository(TicketMessageDocument).save(documents.map((document) => ({ messageId, documentId: document.id })));
    return links.map((link, index) => Object.assign(link, { document: documents[index] }));
  }

  /**
   * A page of the conversation, oldest message first. Each message has its attachments, and each attachment only what
   * a reader needs of its document (never the file path or the hash). A document that was deleted since is left out.
   */
  findPage(ticketId: string, page: { page: number; limit: number }): Promise<PaginatedResult<TicketMessage>> {
    const qb = this.repository
      .createQueryBuilder('message')
      .leftJoin(
        'message.attachments',
        'attachment',
        'EXISTS (SELECT 1 FROM documents live WHERE live.id = attachment.documentId AND live.deleted_at IS NULL)',
      )
      .leftJoin('attachment.document', 'document')
      .addSelect([
        'attachment.id',
        'attachment.messageId',
        'attachment.documentId',
        'document.id',
        'document.title',
        'document.fileName',
        'document.mimeType',
        'document.sizeBytes',
        'document.status',
      ])
      .where('message.ticketId = :ticketId', { ticketId })
      .orderBy('message.createdAt', 'ASC')
      .addOrderBy('message.id', 'ASC');
    return paginate(qb, page);
  }
}
