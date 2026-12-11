import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { ListRegionBlocksQuery } from './list-region-blocks.query';
import { RegionRepository } from '@/modules/region/repositories/region.repository';
import { RegionNotFoundError } from '@/modules/region/errors/region-not-found.error';
import { Region } from '@/modules/region/entities/region.entity';

@QueryHandler(ListRegionBlocksQuery)
export class ListRegionBlocksHandler implements IQueryHandler<
  ListRegionBlocksQuery,
  Region | null
> {
  constructor(private readonly regions: RegionRepository) {}

  async execute({ regionId, scope }: ListRegionBlocksQuery): Promise<Region | null> {
    if (!(await this.regions.findById(regionId)))
      throw new RegionNotFoundError(regionId);
    return this.regions.findByIdWithBlocks(regionId, scope);
  }
}
