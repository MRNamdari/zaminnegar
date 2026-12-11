import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import { Action, Resource } from '../../auth/permissions';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Block } from '../entities/block.entity';
import { BlockNotFoundError } from '../errors/block-not-found.error';
import { BlockRepository } from '../repositories/block.repository';
import { GetBlockDetailQuery } from './get-block-detail.query';

@QueryHandler(GetBlockDetailQuery)
export class GetBlockDetailHandler implements IQueryHandler<GetBlockDetailQuery, Block> {
  constructor(
    private readonly blocks: BlockRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  /** The block with the parcels the caller may read. */
  async execute({ id, actor }: GetBlockDetailQuery): Promise<Block> {
    const block = await this.blocks.findDetailById(id, this.policy.queryScope(actor, Action.read, Resource.parcel));
    if (!block) throw new BlockNotFoundError(id);
    return block;
  }
}
