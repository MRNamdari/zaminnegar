import { TicketSubject } from '@/common/enums/ticket-subject.enum';

/** What an owner sees for each subject. The values are the API's; the labels are for display and can be reworded freely. */
export const TICKET_SUBJECT_LABELS: Record<TicketSubject, string> = {
  [TicketSubject.TECHNICAL_SUPPORT]: 'پشتیبانی فنی',
  [TicketSubject.PARCEL_ISSUE]: 'مشکل مربوط به قطعه',
  [TicketSubject.DOCUMENT_ISSUE]: 'مشکل مربوط به مدارک',
  [TicketSubject.OTHER]: 'سایر',
};
