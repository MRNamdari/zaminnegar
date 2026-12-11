import type { QueryScope } from '../../auth/access/query-scope';

export class ListRegionParcelsQuery {
  constructor(
    public readonly regionId: string,
    /** The parcels the caller may read. */
    public readonly scope: QueryScope,
  ) {}
}
