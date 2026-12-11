import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { BaseRepository } from '../../../common/base/base.repository';
import { escapeLike, paginate, PaginatedResult } from '../../../common/utils/paginate';
import { QueryScopeService, type QueryScope } from '../../auth/access/query-scope';
import { RegionQueryDto } from '../dto/region-query.dto';
import { Region } from '../entities/region.entity';

@Injectable()
export class RegionRepository extends BaseRepository<Region> {
  constructor(
    @InjectRepository(Region) repository: Repository<Region>,
    private readonly scopes: QueryScopeService,
  ) {
    super(repository);
  }

  findByProjectAndName(
    projectId: string,
    name: string,
    manager?: EntityManager,
  ): Promise<Region | null> {
    return this.repo(manager).findOne({ where: { projectId, name } });
  }

  findByIdWithBoundary(
    id: string,
    manager?: EntityManager,
  ): Promise<Region | null> {
    return this.repo(manager).findOne({
      where: { id },
      relations: { boundary: true },
    });
  }

  /** A region with the parcels `parcelScope` allows (and their boundaries). */
  findByIdWithParcels(
    id: string,
    parcelScope: QueryScope,
    manager?: EntityManager,
  ): Promise<Region | null> {
    const parcels = this.scopes.condition(parcelScope, 'parcel');
    return this.repo(manager)
      .createQueryBuilder('region')
      .leftJoinAndSelect('region.parcels', 'parcel', parcels.sql, parcels.params)
      .leftJoinAndSelect('parcel.boundary', 'boundary')
      .where('region.id = :id', { id })
      .getOne();
  }

  /** A region with the blocks `blockScope` allows (and their boundaries). */
  findByIdWithBlocks(
    id: string,
    blockScope: QueryScope,
    manager?: EntityManager,
  ): Promise<Region | null> {
    const blocks = this.scopes.condition(blockScope, 'block');
    return this.repo(manager)
      .createQueryBuilder('region')
      .leftJoinAndSelect('region.blocks', 'block', blocks.sql, blocks.params)
      .leftJoinAndSelect('block.boundary', 'boundary')
      .where('region.id = :id', { id })
      .getOne();
  }

  /** Every relation of a region: project, boundary, and the blocks and parcels the scopes allow (both ordered by name). */
  findDetailById(
    id: string,
    scopes: { blocks: QueryScope; parcels: QueryScope },
    manager?: EntityManager,
  ): Promise<Region | null> {
    const blocks = this.scopes.condition(scopes.blocks, 'block');
    const parcels = this.scopes.condition(scopes.parcels, 'parcel');
    return this.repo(manager)
      .createQueryBuilder('region')
      .leftJoinAndSelect('region.project', 'project')
      .leftJoinAndSelect('region.boundary', 'boundary')
      .leftJoinAndSelect('region.blocks', 'block', blocks.sql, blocks.params)
      .leftJoinAndSelect('region.parcels', 'parcel', parcels.sql, parcels.params)
      .where('region.id = :id', { id })
      .orderBy('block.name', 'ASC')
      .addOrderBy('parcel.name', 'ASC')
      .getOne();
  }

  /** A page of regions, each with `blocksCount` and `parcelsCount` filled in. */
  findPage(
    query: RegionQueryDto,
    scope: QueryScope,
  ): Promise<PaginatedResult<Region>> {
    const qb = this.repository
      .createQueryBuilder('region')
      .loadRelationCountAndMap('region.blocksCount', 'region.blocks')
      .loadRelationCountAndMap('region.parcelsCount', 'region.parcels');
    this.scopes.apply(qb, scope, 'region');
    if (query.projectId)
      qb.andWhere('region.projectId = :projectId', {
        projectId: query.projectId,
      });
    if (query.status)
      qb.andWhere('region.status = :status', { status: query.status });
    if (query.search) {
      qb.andWhere(`region.name ILIKE :search ESCAPE '\\'`, {
        search: `%${escapeLike(query.search)}%`,
      });
    }
    return paginate(
      qb.orderBy('region.createdAt', 'DESC').addOrderBy('region.id', 'ASC'),
      query,
    );
  }

  async countChildren(
    regionId: string,
    manager?: EntityManager,
  ): Promise<{ blocks: number; parcels: number }> {
    const em = manager ?? this.repository.manager;
    const rows: Array<{ blocks: number; parcels: number }> = await em.query(
      `SELECT (SELECT count(*)::int FROM blocks WHERE region_id = $1) AS blocks,
              (SELECT count(*)::int FROM parcels WHERE region_id = $1) AS parcels`,
      [regionId],
    );
    return { blocks: rows[0]?.blocks ?? 0, parcels: rows[0]?.parcels ?? 0 };
  }
}
