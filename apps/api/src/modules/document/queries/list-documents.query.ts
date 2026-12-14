import type { QueryScope } from '../../auth/access/query-scope';
import type { DocumentQueryDto } from '../dto/document-query.dto';

export class ListDocumentsQuery {
  constructor(
    public readonly query: DocumentQueryDto,
    public readonly scope: QueryScope,
  ) {}
}
