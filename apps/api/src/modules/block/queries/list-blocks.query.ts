import type { QueryScope } from '../../auth/access/query-scope';
import { BlockQueryDto } from '../dto/block-query.dto';

export class ListBlocksQuery {
  constructor(
    public readonly dto: BlockQueryDto,
    public readonly scope: QueryScope,
  ) {}
}
