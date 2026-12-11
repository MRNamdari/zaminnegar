import type { QueryScope } from '../../auth/access/query-scope';
export class ListRegionBlocksQuery {
  constructor(
    public readonly regionId: string,
    /** The blocks the caller may read. */
    public readonly scope: QueryScope,
  ) {}
}
