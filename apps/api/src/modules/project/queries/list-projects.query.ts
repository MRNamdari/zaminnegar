import type { QueryScope } from '../../auth/access/query-scope';
import { ProjectQueryDto } from '../dto/project-query.dto';

export class ListProjectsQuery {
  constructor(
    public readonly dto: ProjectQueryDto,
    public readonly scope: QueryScope,
  ) {}
}
