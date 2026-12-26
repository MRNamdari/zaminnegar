import { GetTicketMessagesHandler } from './get-ticket-messages.handler';
import { GetTicketHandler } from './get-ticket.handler';
import { GetAllTicketsHandler, GetOwnerTicketsHandler } from './ticket-list.handlers';

export const TicketQueryHandlers = [GetOwnerTicketsHandler, GetAllTicketsHandler, GetTicketHandler, GetTicketMessagesHandler];
