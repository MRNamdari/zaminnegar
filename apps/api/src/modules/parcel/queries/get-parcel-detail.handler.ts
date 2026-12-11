import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import { Action, Resource } from '../../auth/permissions';
import { Parcel } from '../entities/parcel.entity';
import { ParcelNotFoundError } from '../errors/parcel-not-found.error';
import { ParcelRepository } from '../repositories/parcel.repository';
import { GetParcelDetailQuery } from './get-parcel-detail.query';

@QueryHandler(GetParcelDetailQuery)
export class GetParcelDetailHandler implements IQueryHandler<
  GetParcelDetailQuery,
  Parcel
> {
  constructor(
    private readonly parcels: ParcelRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  async execute({ id, actor }: GetParcelDetailQuery): Promise<Parcel> {
    const parcel = await this.parcels.findDetailById(id, this.policy.queryScope(actor, Action.read, Resource.ownership));
    if (!parcel) throw new ParcelNotFoundError(id);
    return parcel;
  }
}
