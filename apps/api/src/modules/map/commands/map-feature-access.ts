import type { Principal } from '@/modules/auth/auth.types';
import {
  AccessPolicyService,
  projectAttributes,
} from '@/modules/auth/abilities/access-policy.service';
import { RecordAccessService } from '@/modules/auth/access/record-access.service';
import { PermissionDeniedError } from '@/modules/auth/errors/permission-denied.error';
import { Action } from '@/modules/auth/permissions';
import { MapFeatureNotFoundError } from '../errors/map-feature-not-found.error';
import { RESOURCE_OF_LEVEL } from '../map-feature-level';
import type { MapFeatureRow } from '../map-feature-row';
import { MapRepository } from '../repositories/map.repository';

/**
 * Finds the feature and checks that the caller may `action` it. A feature that does not exist and one in a project
 * the caller has nothing to do with answer identically (404), as they do on the per-level routes.
 */
export async function locateAuthorized(
  map: MapRepository,
  access: AccessPolicyService,
  records: RecordAccessService,
  principal: Principal,
  id: string,
  action: Action.update | Action.delete,
): Promise<{ level: MapFeatureRow['level']; projectId: string }> {
  const located = await map.locate(id);
  if (!located || !access.isRelatedTo(principal, located.projectId))
    throw new MapFeatureNotFoundError(id);
  const resource = RESOURCE_OF_LEVEL[located.level];
  const record = await records.load(resource, id, principal.user.id);
  if (access.can(principal, action, resource, record?.attributes ?? projectAttributes(resource, located.projectId)))
    return located;
  // A feature the caller holds the permission for, but not on this record, is not theirs to see.
  throw access.hasGrantIn(principal, action, resource, located.projectId)
    ? new MapFeatureNotFoundError(id)
    : new PermissionDeniedError();
}
