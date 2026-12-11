import { OwnerStatus } from '../enums/owner-status.enum';
import { OwnerType } from '../enums/owner-type.enum';
import type { IParcelOwnership } from './parcel-ownership.interface';
import type { IProject } from './project.interface';

/** A person or organization that can hold shares in parcels of one project. Always backed by a user account. */
export interface IOwner {
  id: string;
  projectId: string;
  userId: string;
  name: string;
  /** Contact details come from the owner's user account. */
  phone?: string | null;
  email?: string | null;
  secondPhoneNumber?: string | null;
  notes?: string | null;
  status: OwnerStatus;
  nationalId: string;
  /** `YYYY-MM-DD`. */
  dateOfBirth?: string | null;
  fatherName?: string | null;
  createdAt: Date;
  updatedAt: Date;
  type: OwnerType;
  /** Only present when the relation is explicitly loaded. */
  project?: IProject;
  ownerships?: IParcelOwnership[];
}
