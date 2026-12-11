import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import { Action, Resource } from '../../auth/permissions';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Region } from '../entities/region.entity';
import { RegionNotFoundError } from '../errors/region-not-found.error';
import { RegionRepository } from '../repositories/region.repository';
import { GetRegionDetailQuery } from './get-region-detail.query';

@QueryHandler(GetRegionDetailQuery)
export class GetRegionDetailHandler implements IQueryHandler<GetRegionDetailQuery, Region> {
  constructor(
    private readonly regions: RegionRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  /** The region with the blocks and parcels the caller may read. */
  async execute({ id, actor }: GetRegionDetailQuery): Promise<Region> {
    const region = await this.regions.findDetailById(id, {
      blocks: this.policy.queryScope(actor, Action.read, Resource.block),
      parcels: this.policy.queryScope(actor, Action.read, Resource.parcel),
    });
    if (!region) throw new RegionNotFoundError(id);
    return region;
  }
}
