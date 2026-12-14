import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { BaseRepository } from '../../../common/base/base.repository';
import { QueryScopeService, type QueryScope } from '../../auth/access/query-scope';
import {
  escapeLike,
  PaginatedResult,
} from '../../../common/utils/paginate';
import { OwnerQueryDto } from '../dto/owner-query.dto';
import { Owner } from '../entities/owner.entity';
import { ParcelOwnership } from '../../parcel/entities/parcel-ownership.entity';

@Injectable()
export class OwnerRepository extends BaseRepository<Owner> {
  constructor(
    @InjectRepository(Owner) repository: Repository<Owner>,
    private readonly scopes: QueryScopeService,
  ) {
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

  /** The owner record the account has in the project (at most one), if any. */
  findByUser(projectId: string, userId: string, manager?: EntityManager): Promise<Owner | null> {
    return this.repo(manager).findOne({ where: { projectId, userId } });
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
    scope: QueryScope,
  ): Promise<PaginatedResult<Owner>> {
    const qb = this.repository
      .createQueryBuilder('owner');

    this.scopes.apply(qb, scope, 'owner');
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
