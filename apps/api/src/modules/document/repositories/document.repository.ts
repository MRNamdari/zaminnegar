import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { BaseRepository } from '@/common/base/base.repository';
import { escapeLike, paginate, PaginatedResult } from '@/common/utils/paginate';
import { QueryScopeService, type QueryScope } from '../../auth/access/query-scope';
import { DocumentQueryDto } from '../dto/document-query.dto';
import { Document } from '../entities/document.entity';

/** Every read leaves soft-deleted documents out. */
@Injectable()
export class DocumentRepository extends BaseRepository<Document> {
  constructor(
    @InjectRepository(Document) repository: Repository<Document>,
    private readonly scopes: QueryScopeService,
  ) {
    super(repository);
  }

  /** Locks the row for the rest of the transaction, so a decision and an edit cannot interleave. */
  findByIdForUpdate(id: string, manager: EntityManager): Promise<Document | null> {
    return this.repo(manager)
      .createQueryBuilder('document')
      .setLock('pessimistic_write')
      .where('document.id = :id', { id })
      .getOne();
  }

  /**
   * The documents among `ids` that still exist, with what it takes to tell what they belong to and who uploaded them,
   * and what a listing shows of them. Never the file path or the hash.
   */
  findByIds(ids: readonly string[], manager?: EntityManager): Promise<Document[]> {
    return this.repo(manager).find({
      where: { id: In([...ids]) },
      select: {
        id: true,
        projectId: true,
        parcelId: true,
        ownerId: true,
        createdById: true,
        status: true,
        title: true,
        fileName: true,
        mimeType: true,
        sizeBytes: true,
      },
    });
  }

  async findPage(query: DocumentQueryDto, scope: QueryScope): Promise<PaginatedResult<Document>> {
    const qb = this.repository.createQueryBuilder('document');

    this.scopes.apply(qb, scope, 'document');
    if (query.projectId) qb.andWhere('document.projectId = :projectId', { projectId: query.projectId });
    if (query.parcelId) qb.andWhere('document.parcelId = :parcelId', { parcelId: query.parcelId });
    if (query.ownerId) qb.andWhere('document.ownerId = :ownerId', { ownerId: query.ownerId });
    if (query.status) qb.andWhere('document.status = :status', { status: query.status });
    if (query.search) {
      qb.andWhere(`document.title ILIKE :search ESCAPE '\\'`, { search: `%${escapeLike(query.search)}%` });
    }
    qb.orderBy('document.createdAt', 'DESC').addOrderBy('document.id', 'ASC');
    return paginate(qb, query);
  }

  /** Documents are never hard-deleted: this sets `deleted_at`. The file stays on the file server. */
  override async deleteById(id: string, manager?: EntityManager): Promise<boolean> {
    const result = await this.repo(manager).softDelete({ id });
    return (result.affected ?? 0) > 0;
  }
}
