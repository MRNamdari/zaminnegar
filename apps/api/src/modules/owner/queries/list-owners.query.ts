import type { QueryScope } from '../../auth/access/query-scope';
import { OwnerQueryDto } from '../dto/owner-query.dto';

export class ListOwnersQuery {
  constructor(
    public readonly dto: OwnerQueryDto,
    public readonly scope: QueryScope,
  ) {}
}
