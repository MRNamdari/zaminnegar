import { Injectable } from '@nestjs/common';
import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import { Target, type Action, type Resource } from '../permissions';
import { ResourceAccessRegistry } from './resource-access';

/** One way the caller may reach records of a resource: in these projects (null = all), these records (target). */
export interface ScopeGrant {
  readonly target: Target;
  readonly projectIds: readonly string[] | null;
}

/**
 * Which records of `resource` the caller may `action`, as data. It is built by the policy service from the grants
 * of the principal, carried by the request to the handlers, and turned into SQL by `QueryScopeService`. An empty
 * list of grants matches nothing.
 */
export interface QueryScope {
  readonly resource: Resource;
  readonly action: Action;
  readonly userId: string;
  readonly grants: readonly ScopeGrant[];
}

export interface ScopeCondition {
  readonly sql: string;
  readonly params: Record<string, unknown>;
}

/**
 * Turns a `QueryScope` into a SQL condition over the records of its resource, using the access definition of the
 * resource (project column, own relation). Usable in a WHERE clause or in the ON condition of a join, which is how
 * the children of a record (the ownerships of a parcel) are limited to what the caller may see.
 */
@Injectable()
export class QueryScopeService {
  constructor(private readonly registry: ResourceAccessRegistry) {}

  /**
   * @param alias   alias of the resource's table in the query
   * @param prefix  distinguishes the parameter names when several scopes are used in one query
   */
  condition(scope: QueryScope, alias: string, prefix = alias): ScopeCondition {
    const definition = this.registry.require(scope.resource);
    const params: Record<string, unknown> = {};
    const userParam = `${prefix}ScopeUser`;
    params[userParam] = scope.userId;

    const alternatives: string[] = [];
    scope.grants.forEach((grant, index) => {
      const own = definition.ownedBy?.(alias, `:${userParam}`);
      if (grant.target === Target.own && !own) return; // nothing relates to the caller: the grant reaches nothing
      if (definition.ownConditions?.[scope.action] && grant.target === Target.own)
        throw new Error(
          `Record state conditions of ${scope.resource}:${scope.action} cannot be applied in a query scope`,
        );

      const parts: string[] = [];
      if (grant.projectIds !== null) {
        if (grant.projectIds.length === 0) return;
        if (!definition.projectOf)
          throw new Error(`${scope.resource} records belong to no project`);
        const name = `${prefix}ScopeProjects${index}`;
        parts.push(`${definition.projectOf(alias)} IN (:...${name})`);
        params[name] = [...grant.projectIds];
      }
      if (grant.target === Target.own && own) parts.push(`(${own})`);
      if (grant.target === Target.others && own) parts.push(`NOT (${own})`);
      alternatives.push(parts.length > 0 ? `(${parts.join(' AND ')})` : 'TRUE');
    });

    if (alternatives.length === 0) return { sql: 'FALSE', params };
    if (alternatives.includes('TRUE')) return { sql: 'TRUE', params };
    return { sql: `(${alternatives.join(' OR ')})`, params };
  }

  /** Restricts the query to the records the scope allows. `alias` is the alias of the resource in the query. */
  apply<T extends ObjectLiteral>(
    query: SelectQueryBuilder<T>,
    scope: QueryScope,
    alias: string,
  ): SelectQueryBuilder<T> {
    const { sql, params } = this.condition(scope, alias);
    return query.andWhere(sql, params);
  }
}
