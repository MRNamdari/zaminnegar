import type { QueryScope } from '../../auth/access/query-scope';
import { BoundaryQueryDto } from '../dto/boundary-query.dto';

export class ListBoundariesQuery {
  constructor(
    public readonly dto: BoundaryQueryDto,
    public readonly scope: QueryScope,
  ) {}
}
