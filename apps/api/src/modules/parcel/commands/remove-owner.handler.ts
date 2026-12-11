import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import { Action, Resource } from '../../auth/permissions';
import { OwnerRepository } from '@/modules/owner/repositories/owner.repository';
import { DataSource } from 'typeorm';
import { OwnershipNotFoundError } from '../errors/ownership-not-found.error';
import { ParcelNotFoundError } from '../errors/parcel-not-found.error';
import { ParcelOwnershipRepository } from '../repositories/parcel-ownership.repository';
import { ParcelRepository } from '../repositories/parcel.repository';
import { RemoveOwnerCommand } from './remove-owner.command';

@CommandHandler(RemoveOwnerCommand)
export class RemoveOwnerHandler implements ICommandHandler<
  RemoveOwnerCommand,
  void
> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly parcels: ParcelRepository,
    private readonly ownerships: ParcelOwnershipRepository,
    private readonly owners: OwnerRepository,
    private readonly policy: AccessPolicyService,
  ) {}

  async execute({ actor, parcelId, ownerId }: RemoveOwnerCommand): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const parcel = await this.parcels.findByIdForUpdate(parcelId, manager);
      if (!parcel) throw new ParcelNotFoundError(parcelId);
      const owner = await this.owners.findById(ownerId, manager);
      this.policy.assertCan(
        actor,
        Action.delete,
        Resource.ownership,
        projectAttributes(Resource.ownership, parcel.projectId, owner?.userId === actor.user.id),
      );
      if (!(await this.ownerships.remove(parcelId, ownerId, manager))) {
        throw new OwnershipNotFoundError(parcelId, ownerId);
      }
    });
  }
}
