import { ParcelQueryDto } from '../dto/parcel-query.dto';
import type { QueryAuthorizationScope } from '../../auth/abilities/query-scope.types';

export class ListParcelsQuery {
  constructor(
    public readonly dto: ParcelQueryDto,
    public readonly authorizationScope: QueryAuthorizationScope,
  ) {}
}
