export enum DocumentStatus {
  /** Uploaded by the owner, waiting for a project member. */
  pending = 'pending',
  /** A project member has picked it up. */
  review = 'review',
  /** Turned down by a project member (with a reason). Final. */
  rejected = 'rejected',
  /** Accepted by a project member. Final; the owner can no longer change it. */
  approved = 'approved',
}
