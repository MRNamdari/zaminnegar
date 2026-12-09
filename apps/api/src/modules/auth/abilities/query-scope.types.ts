import type { MongoQuery } from '@casl/ability';
import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import type { Action, Resource } from '../permissions';

export interface QueryScopeRule {
  readonly conditions?: MongoQuery;
  readonly inverted: boolean;
}

/** The effective authorization rules a list query must enforce in the database. */
export interface QueryAuthorizationScope {
  readonly principalId: string;
  readonly resource: Resource;
  readonly action: Action;
  /** null means the grant is not limited to particular projects. */
  readonly projectIds: readonly string[] | null;
  readonly rules: readonly QueryScopeRule[];
}

/** Resource-specific translation of authorization rules into database predicates. */
export interface QueryScopeAdapter<T extends ObjectLiteral> {
  apply(
    query: SelectQueryBuilder<T>,
    scope: QueryAuthorizationScope,
  ): SelectQueryBuilder<T>;
}
