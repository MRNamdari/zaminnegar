import { ParcelQueryDto } from '../dto/parcel-query.dto';
import type { Principal } from '../../auth/auth.types';
import type { QueryScope } from '../../auth/access/query-scope';

export class ListParcelsQuery {
  constructor(
    public readonly dto: ParcelQueryDto,
    /** The parcels the caller may read. */
    public readonly scope: QueryScope,
    public readonly actor: Principal,
  ) {}
}
