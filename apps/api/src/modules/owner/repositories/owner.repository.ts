import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { BaseRepository } from '../../../common/base/base.repository';
import { applyProjectScope } from '../../../common/utils/project-scope';
import {
  escapeLike,
  PaginatedResult,
} from '../../../common/utils/paginate';
import { OwnerQueryDto } from '../dto/owner-query.dto';
import { Owner } from '../entities/owner.entity';
import { ParcelOwnership } from '../../parcel/entities/parcel-ownership.entity';

@Injectable()
export class OwnerRepository extends BaseRepository<Owner> {
  constructor(@InjectRepository(Owner) repository: Repository<Owner>) {
    super(repository);
  }

  async findById(id: string, manager?: EntityManager): Promise<Owner | null> {
    const qb = this.repo(manager)
      .createQueryBuilder('owner')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT po.parcel_id)')
          .from(ParcelOwnership, 'po')
          .where('po.owner_id = owner.id');
      }, 'parcelsCount')
      .addSelect((subQuery) => {
        return subQuery
          .select('COALESCE(SUM(po.share_pct * COALESCE(pb.manual_area_m2, pb.computed_area_m2) / 100), 0)')
          .from(ParcelOwnership, 'po')
          .innerJoin('po.parcel', 'p')
          .innerJoin('p.boundary', 'pb')
          .where('po.owner_id = owner.id');
      }, 'totalArea')
      .where('owner.id = :id', { id });
    const { entities, raw } = await qb.getRawAndEntities();
    const owner = entities[0];
    if (!owner) return null;

    owner.parcelsCount = Number(raw[0].parcelsCount);
    owner.totalArea = Number(raw[0].totalArea);
    return owner;
  }

  async findPage(
    query: OwnerQueryDto,
    projectScope: string[] | null = null,
  ): Promise<PaginatedResult<Owner>> {
    const qb = this.repository
      .createQueryBuilder('owner')
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(DISTINCT po.parcel_id)')
          .from(ParcelOwnership, 'po')
          .where('po.owner_id = owner.id');
      }, 'parcelsCount')
      .addSelect((subQuery) => {
        return subQuery
          .select('COALESCE(SUM(po.share_pct * COALESCE(pb.manual_area_m2, pb.computed_area_m2) / 100), 0)')
          .from(ParcelOwnership, 'po')
          .innerJoin('po.parcel', 'p')
          .innerJoin('p.boundary', 'pb')
          .where('po.owner_id = owner.id');
      }, 'totalArea');

    applyProjectScope(qb, 'owner.projectId', projectScope);
    if (query.projectId)
      qb.andWhere('owner.projectId = :projectId', {
        projectId: query.projectId,
      });
    if (query.search) {
      qb.andWhere(`owner.name ILIKE :search ESCAPE '\\'`, {
        search: `%${escapeLike(query.search)}%`,
      });
    }
    const pageQuery = qb
      .orderBy('owner.name', 'ASC')
      .addOrderBy('owner.id', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    const { entities, raw } = await pageQuery.getRawAndEntities();
    const total = await pageQuery.getCount();

    const items = entities.map((owner, index) => {
      owner.parcelsCount = Number(raw[index].parcelsCount);
      owner.totalArea = Number(raw[index].totalArea);
      return owner;
    });

    return { items, total, page: query.page, limit: query.limit };
  }
}
