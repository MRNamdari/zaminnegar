import type { QueryScope } from '../../auth/access/query-scope';
import { RegionQueryDto } from '../dto/region-query.dto';

export class ListRegionsQuery {
  constructor(
    public readonly dto: RegionQueryDto,
    public readonly scope: QueryScope,
  ) {}
}
