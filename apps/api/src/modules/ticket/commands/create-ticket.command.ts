import type { TicketSubject } from '@/common/enums/ticket-subject.enum';
import type { Principal } from '../../auth/auth.types';

export interface CreateTicketInput {
  projectId: string;
  parcelId: string;
  subject: TicketSubject;
  title: string;
  /** What the owner asks: it becomes the first message of the ticket. */
  content: string;
  /** Documents the owner uploaded beforehand for this parcel; they travel with the first message. */
  documentIds?: readonly string[];
}

/** An owner opens a ticket about one parcel they hold a share in. The owner is the caller: it is never in the input. */
export class CreateTicketCommand {
  constructor(
    public readonly actor: Principal,
    public readonly input: CreateTicketInput,
  ) {}
}
