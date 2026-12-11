import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { QueryScopeService, type QueryScope } from '../../auth/access/query-scope';
import { ParcelOwnership } from '../entities/parcel-ownership.entity';

/** Composite primary key (parcelId, ownerId), so this does not extend BaseRepository. */
@Injectable()
export class ParcelOwnershipRepository {
  constructor(
    @InjectRepository(ParcelOwnership)
    private readonly repository: Repository<ParcelOwnership>,
    private readonly scopes: QueryScopeService,
  ) {}

  private repo(manager?: EntityManager): Repository<ParcelOwnership> {
    return manager ? manager.getRepository(ParcelOwnership) : this.repository;
  }

  build(data: Partial<ParcelOwnership>): ParcelOwnership {
    return this.repository.create(data);
  }

  find(
    parcelId: string,
    ownerId: string,
    manager?: EntityManager,
  ): Promise<ParcelOwnership | null> {
    return this.repo(manager).findOne({ where: { parcelId, ownerId } });
  }

  findByParcel(
    parcelId: string,
    manager?: EntityManager,
  ): Promise<ParcelOwnership[]> {
    return this.repo(manager).find({
      where: { parcelId },
      order: { createdAt: 'ASC' },
    });
  }

  findByOwner(
    ownerId: string,
    manager?: EntityManager,
  ): Promise<ParcelOwnership[]> {
    return this.repo(manager).find({
      where: { ownerId },
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Sum of all shares of a parcel, optionally excluding one owner (when updating that
   * owner's share). Postgres returns `numeric` as string, hence the conversion.
   * Call it inside the transaction that holds ParcelRepository.findByIdForUpdate.
   */
  async sumSharePct(
    parcelId: string,
    excludeOwnerId?: string,
    manager?: EntityManager,
  ): Promise<number> {
    const qb = this.repo(manager)
      .createQueryBuilder('ownership')
      .select('COALESCE(SUM(ownership.sharePct), 0)', 'total')
      .where('ownership.parcelId = :parcelId', { parcelId });
    if (excludeOwnerId)
      qb.andWhere('ownership.ownerId <> :excludeOwnerId', { excludeOwnerId });
    const row = await qb.getRawOne<{ total: string }>();
    return Number(row?.total ?? 0);
  }

  save(
    ownership: ParcelOwnership,
    manager?: EntityManager,
  ): Promise<ParcelOwnership> {
    return this.repo(manager).save(ownership);
  }

  async remove(
    parcelId: string,
    ownerId: string,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await this.repo(manager).delete({ parcelId, ownerId });
    return (result.affected ?? 0) > 0;
  }

  async removeByOwner(ownerId: string, manager?: EntityManager): Promise<void> {
    await this.repo(manager).delete({ ownerId });
  }

  /** The ownerships of a parcel that `scope` allows, each with its `owner` relation loaded (parcel profile view). */
  findByParcelWithOwner(
    parcelId: string,
    scope: QueryScope,
    manager?: EntityManager,
  ): Promise<ParcelOwnership[]> {
    const qb = this.repo(manager)
      .createQueryBuilder('ownership')
      .leftJoinAndSelect('ownership.owner', 'owner')
      .where('ownership.parcelId = :parcelId', { parcelId })
      .orderBy('ownership.createdAt', 'ASC');
    return this.scopes.apply(qb, scope, 'ownership').getMany();
  }

  /** Ownerships of an owner with each `parcel` relation loaded (highlight all parcels of an owner). */
  /**
   * Shares held by any of `ownerIds` with each `parcel` (and its boundary) loaded, optionally only on one parcel.
   * Co-owners' shares are not returned: the owner portal never shows them.
   */
  findByOwnersWithParcel(
    ownerIds: readonly string[],
    parcelId?: string,
    manager?: EntityManager,
  ): Promise<ParcelOwnership[]> {
    return this.repo(manager).find({
      where: { ownerId: In([...ownerIds]), ...(parcelId ? { parcelId } : {}) },
      relations: { parcel: { boundary: true } },
      order: { createdAt: 'ASC' },
    });
  }

  /** The ownerships of an owner that `scope` allows, each with its `parcel` (and its boundary) loaded. */
  findByOwnerWithParcel(
    ownerId: string,
    scope: QueryScope,
    manager?: EntityManager,
  ): Promise<ParcelOwnership[]> {
    const qb = this.repo(manager)
      .createQueryBuilder('ownership')
      .leftJoinAndSelect('ownership.parcel', 'parcel')
      .leftJoinAndSelect('parcel.boundary', 'boundary')
      .where('ownership.ownerId = :ownerId', { ownerId })
      .orderBy('ownership.createdAt', 'ASC');
    return this.scopes.apply(qb, scope, 'ownership').getMany();
  }

}
