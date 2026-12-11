import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import { Action, Resource } from '../../auth/permissions';
import { OwnerRepository } from '@/modules/owner/repositories/owner.repository';
import { DataSource, EntityManager } from 'typeorm';
import { exceedsFullOwnership, remainingShare } from '@/common/utils/share';
import { ParcelOwnership } from '../entities/parcel-ownership.entity';
import { OwnershipNotFoundError } from '../errors/ownership-not-found.error';
import { ParcelNotFoundError } from '../errors/parcel-not-found.error';
import { SharesExceededError } from '../errors/shares-exceeded.error';
import { ParcelOwnershipRepository } from '../repositories/parcel-ownership.repository';
import { ParcelRepository } from '../repositories/parcel.repository';
import { UpdateOwnershipCommand } from './update-ownership.command';

@CommandHandler(UpdateOwnershipCommand)
export class UpdateOwnershipHandler implements ICommandHandler<
  UpdateOwnershipCommand,
  ParcelOwnership
> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly parcels: ParcelRepository,
    private readonly ownerships: ParcelOwnershipRepository,
    private readonly owners: OwnerRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  execute({
    actor,
    parcelId,
    ownerId,
    dto,
  }: UpdateOwnershipCommand): Promise<ParcelOwnership> {
    return this.dataSource.transaction(async (manager) => {
      const parcel = await this.parcels.findByIdForUpdate(parcelId, manager);
      if (!parcel) throw new ParcelNotFoundError(parcelId);
      await this.assertMay(actor, parcel.projectId, ownerId, manager);

      const ownership = await this.ownerships.find(parcelId, ownerId, manager);
      if (!ownership) throw new OwnershipNotFoundError(parcelId, ownerId);

      const others = await this.ownerships.sumSharePct(
        parcelId,
        ownerId,
        manager,
      );
      if (exceedsFullOwnership(others, dto.sharePct)) {
        throw new SharesExceededError(dto.sharePct, remainingShare(others));
      }

      ownership.sharePct = dto.sharePct;
      return this.ownerships.save(ownership, manager);
    });
  }

  /** Whether the share relates to the caller is decided by the owner it belongs to. */
  private async assertMay(actor: UpdateOwnershipCommand['actor'], projectId: string, ownerId: string, manager: EntityManager): Promise<void> {
    const owner = await this.owners.findById(ownerId, manager);
    this.policy.assertCan(actor, Action.update, Resource.ownership, projectAttributes(Resource.ownership, projectId, owner?.userId === actor.user.id));
  }
}
