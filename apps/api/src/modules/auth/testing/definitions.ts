import { documentAccess } from '../../document/document.access';
import { ownershipAccess, parcelAccess } from '../../parcel/parcel.access';
import { projectAccess } from '../../project/project.access';
import { auditAccess } from '../../audit/audit.access';
import { regionAccess } from '../../region/region.access';
import { memberAccess } from '../../user-role-assignments/member.access';
import { userAccess } from '../../users/user.access';
import { ticketAccess } from '../../ticket/ticket.access';

/** The definitions the specs run against: the real ones, so the specs cover them too. */
export const blockAccessForTests = [documentAccess, parcelAccess, ownershipAccess, projectAccess, regionAccess, memberAccess, userAccess, auditAccess, ticketAccess];
