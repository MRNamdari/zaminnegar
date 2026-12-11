import type { ResourceAccessDefinition } from '../auth/access/resource-access';
import { Resource } from '../auth/permissions';

/** A parcel is `own` for the users that hold a share in it. */
export const parcelAccess: ResourceAccessDefinition = {
  resource: Resource.parcel,
  table: 'parcels',
  idColumn: 'id',
  projectOf: (alias) => `${alias}.project_id`,
  ownedBy: (alias, user) =>
    `EXISTS (SELECT 1 FROM parcel_ownerships own_po JOIN owners own_o ON own_o.id = own_po.owner_id
             WHERE own_po.parcel_id = ${alias}.id AND own_o.user_id = ${user})`,
};

/** A share is `own` for the user of the owner record that holds it. A share belongs to the project of its parcel. */
export const ownershipAccess: ResourceAccessDefinition = {
  resource: Resource.ownership,
  table: 'parcel_ownerships',
  projectOf: (alias) =>
    `(SELECT own_p.project_id FROM parcels own_p WHERE own_p.id = ${alias}.parcel_id)`,
  ownedBy: (alias, user) =>
    `EXISTS (SELECT 1 FROM owners own_o WHERE own_o.id = ${alias}.owner_id AND own_o.user_id = ${user})`,
  relationFromRequest: true,
};
