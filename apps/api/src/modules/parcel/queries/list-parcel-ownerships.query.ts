/** The owners of a parcel with their shares (click a parcel -> owner profiles). */
import type { QueryScope } from '../../auth/access/query-scope';

export class ListParcelOwnershipsQuery {
  constructor(
    public readonly parcelId: string,
    /** The ownerships the caller may read. */
    public readonly scope: QueryScope,
  ) {}
}
