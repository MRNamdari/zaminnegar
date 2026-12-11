import type { QueryScope } from '../../auth/access/query-scope';

export class ListBlockParcelsQuery {
  constructor(
    public readonly blockId: string,
    /** The parcels the caller may read. */
    public readonly scope: QueryScope,
  ) {}
}
