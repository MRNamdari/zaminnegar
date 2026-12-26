import { ChangeTicketStatusHandler, CloseTicketHandler } from './change-ticket-status.handler';
import { CreateTicketHandler } from './create-ticket.handler';
import { SendTicketMessageHandler } from './send-ticket-message.handler';

export const TicketCommandHandlers = [CreateTicketHandler, SendTicketMessageHandler, ChangeTicketStatusHandler, CloseTicketHandler];
