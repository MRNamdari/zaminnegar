import type { MongoQuery } from '@casl/ability';
import { Injectable } from '@nestjs/common';
import type { Principal, ResourceAttributes } from '../auth.types';
import type { Action, Resource } from '../permissions';

/**
 * What the authorization layer needs to know about one resource, declared once next to the resource's own module
 * and registered with `ResourceAccessRegistry`. Everything record-level is derived from it:
 *
 *   - a single record is loaded (`RecordAccessService`) with its project and its relation to the caller, and the
 *     permission is checked against those attributes;
 *   - a list is restricted in SQL (`QueryScopeService`) with the very same project column and relation predicate.
 *
 * Adding record-level access to a new resource means writing one definition, nothing else in the auth module.
 * Table and column names are constants of the definition; they never come from a request.
 */
export interface ResourceAccessDefinition {
  readonly resource: Resource;
  readonly table: string;
  /** Primary key column used to load a single record by id. Omit for records without a single-column key. */
  readonly idColumn?: string;
  /** SQL expression for the project of a record, over its table alias. Omit for records that belong to no project. */
  readonly projectOf?: (alias: string) => string;
  /**
   * SQL predicate: the record relates to the user. `alias` is the alias of the record's table in the query and `user`
   * the SQL reference of the user id (a bound parameter). Omit for resources without an "own" relation: nothing is
   * then `own`, every record is `others`, and only the `any` target is offered.
   */
  readonly ownedBy?: (alias: string, user: string) => string;
  /** The same relation for a record whose attributes are already at hand (no query), for resources where they suffice. */
  readonly ownedByAttributes?: (
    attributes: ResourceAttributes,
    principal: Principal,
  ) => boolean;
  /** Further attributes rules may test, loaded with a single record: attribute name -> column of the table. */
  readonly attributes?: Readonly<Record<string, string>>;
  /** Extra conditions that narrow `own` grants of an action (for example: own documents are editable until approved). */
  readonly ownConditions?: Readonly<Partial<Record<Action, MongoQuery>>>;
  /**
   * How a record that is about to be created relates to the caller, when the request does not decide it. A record
   * the caller creates is `own` for resources whose relation is "created by me"; for the others (a parcel does not
   * start out held by whoever creates it) it is `others`, the default.
   */
  readonly createdRelation?: 'own' | 'others';
  /**
   * True when whether a new record will relate to the caller depends on the request (an ownership for a given owner,
   * a document for a given owner record). The guard then only requires a grant in the project, and the handler checks
   * the relation of the record it is about to create.
   */
  readonly relationFromRequest?: boolean;
}

/** The access definitions of every resource, filled by the modules that own the resources. */
@Injectable()
export class ResourceAccessRegistry {
  private readonly definitions = new Map<Resource, ResourceAccessDefinition>();

  register(...definitions: readonly ResourceAccessDefinition[]): void {
    for (const definition of definitions)
      this.definitions.set(definition.resource, definition);
  }

  get(resource: Resource): ResourceAccessDefinition | undefined {
    return this.definitions.get(resource);
  }

  require(resource: Resource): ResourceAccessDefinition {
    const definition = this.definitions.get(resource);
    if (!definition)
      throw new Error(`No access definition is registered for "${resource}"`);
    return definition;
  }

  /**
   * Adds `isOwn` to attributes that lack it, for resources whose relation follows from the attributes themselves.
   * For others `isOwn` stays undefined, which only an `any` grant matches (fail closed).
   */
  relate(
    principal: Principal,
    resource: Resource,
    attributes: ResourceAttributes,
  ): ResourceAttributes {
    if (attributes.isOwn !== undefined) return attributes;
    const own = this.definitions
      .get(resource)
      ?.ownedByAttributes?.(attributes, principal);
    return own === undefined ? attributes : { ...attributes, isOwn: own };
  }
}

/**
 * The relation "created by the caller", for resources that have nothing else to relate a record to a user:
 * `created_by` is filled by the database from the acting user and never changes. A record without a creator (seeded,
 * created by the system) relates to nobody.
 */
export const createdByCaller: Pick<
  ResourceAccessDefinition,
  'ownedBy' | 'ownedByAttributes' | 'createdRelation'
> = {
  ownedBy: (alias, user) => `COALESCE(${alias}.created_by = ${user}, false)`,
  ownedByAttributes: ({ createdById }, principal) => createdById === principal.user.id,
  createdRelation: 'own',
};
