/** The parcels an owner holds shares in (select or search an owner -> highlight their parcels). */
import type { QueryScope } from '../../auth/access/query-scope';

export class ListOwnerParcelsQuery {
  constructor(
    public readonly ownerId: string,
    /** The ownerships the caller may read. */
    public readonly scope: QueryScope,
  ) {}
}
