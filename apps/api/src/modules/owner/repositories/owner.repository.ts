import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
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

  findByIds(ids: readonly string[]): Promise<Owner[]> {
    return this.repository.find({ where: { id: In([...ids]) }, order: { name: 'ASC' } });
  }

  findById(id: string, manager?: EntityManager): Promise<Owner | null> {
    return this.repo(manager)
      .createQueryBuilder('owner')
      .where('owner.id = :id', { id })
      .getOne();
  }

  /** Does the account already have an owner record in the project? */
  async existsForUser(
    projectId: string,
    userId: string,
    manager: EntityManager,
  ): Promise<boolean> {
    return (
      (await manager
        .getRepository(Owner)
        .count({ where: { projectId, userId } })) > 0
    );
  }

  async findPage(
    query: OwnerQueryDto,
    projectScope: string[] | null = null,
  ): Promise<PaginatedResult<Owner>> {
    const qb = this.repository
      .createQueryBuilder('owner');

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
    const [items, total] = await pageQuery.getManyAndCount();

    return { items, total, page: query.page, limit: query.limit };
  }
}
