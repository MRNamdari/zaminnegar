import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { ResourceAttributes } from '../auth.types';
import { Resource } from '../permissions';
import { projectAttributes } from '../abilities/access-policy.service';
import { UUID_PATTERN } from '../utils/uuid';
import { firstRow } from '../utils/sql';
import { ResourceAccessRegistry } from './resource-access';

/** A record as the authorization rules see it. */
export interface RecordAccess {
  readonly projectId: string;
  /** The attributes the rules are evaluated against: project, relation to the caller, and the definition's extras. */
  readonly attributes: ResourceAttributes;
}

/**
 * Loads what authorization needs to know about one record, from the database: the project that owns it (decided
 * here, never from a project id the client sends), whether it relates to the caller, and the further attributes the
 * definition declares.
 */
@Injectable()
export class RecordAccessService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly registry: ResourceAccessRegistry,
  ) {}

  /** The record's access attributes, or null when it does not exist, has no project or the id is not a UUID. */
  async load(
    resource: Resource,
    id: string,
    userId: string,
  ): Promise<RecordAccess | null> {
    const definition = this.registry.get(resource);
    if (
      !definition?.projectOf ||
      !definition.idColumn ||
      !UUID_PATTERN.test(id)
    )
      return null;

    const extras = Object.entries(definition.attributes ?? {});
    const own = definition.ownedBy
      ? `(${definition.ownedBy('r', '$2::uuid')})`
      : 'false';
    const row = await firstRow<Record<string, unknown>>(
      this.dataSource,
      `SELECT ${definition.projectOf('r')} AS "projectId", ${own} AS "isOwn"${extras
        .map(([, column], index) => `, r.${column} AS "extra${index}"`)
        .join('')}
       FROM ${definition.table} r WHERE r.${definition.idColumn} = $1`,
      [id, userId],
    );
    if (!row) return null;

    const projectId = row.projectId as string;
    const attributes: Record<string, unknown> = {
      ...projectAttributes(resource, projectId, row.isOwn === true),
    };
    extras.forEach(([name], index) => {
      attributes[name] = row[`extra${index}`];
    });
    return { projectId, attributes };
  }
}
