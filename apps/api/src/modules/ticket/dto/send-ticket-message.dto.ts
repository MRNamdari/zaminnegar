import { AttachedDocuments, MessageContent } from './ticket-text';

export class SendTicketMessageDto {
  @MessageContent('The message')
  content!: string;

  @AttachedDocuments()
  documentIds?: string[];
}
