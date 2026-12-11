import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PaginatedResult } from '@/common/utils/paginate';
import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import { Action, Resource } from '../../auth/permissions';
import { Parcel } from '../entities/parcel.entity';
import { ParcelRepository } from '../repositories/parcel.repository';
import { ListParcelsQuery } from './list-parcels.query';

@QueryHandler(ListParcelsQuery)
export class ListParcelsHandler implements IQueryHandler<ListParcelsQuery, PaginatedResult<Parcel>> {
  constructor(
    private readonly parcels: ParcelRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  /** Parcels the caller may read, each with the shares the caller may read (an owner sees their own). */
  execute({ dto, scope, actor }: ListParcelsQuery): Promise<PaginatedResult<Parcel>> {
    return this.parcels.findPage(dto, scope, this.policy.queryScope(actor, Action.read, Resource.ownership));
  }
}
