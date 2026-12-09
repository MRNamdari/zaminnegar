import type { ForcedSubject, MongoAbility, MongoQuery, RawRuleFrom } from '@casl/ability';
import { Action, Resource, type PermissionRef } from '../permissions';

/** CASL subject types are the resource names: `'parcel'`, `'member'`, ... */
export type SubjectName = `${Resource}`;

/** A subject is a type name (rule lookup) or an instance tagged with its type (condition evaluation). */
export type AppSubject = SubjectName | ForcedSubject<SubjectName>;

export type AppAbility = MongoAbility<[Action, AppSubject]>;

/** A rule as plain data: `{ action, subject, fields?, conditions? }`. */
export type AppRule = RawRuleFrom<[Action, SubjectName], MongoQuery>;

/** Properties of `member` records a project role may read. Contact details are never part of it. */
export const MEMBER_PUBLIC_FIELDS = ['projectId', 'userId', 'username', 'roleId', 'roleName', 'roleDisplayName', 'roleIsSystem', 'createdAt', 'updatedAt'] as const;

/**
 * Attribute-level limits, keyed by `resource:action`. A grant without an entry covers every field. Applied to the
 * rules built from a project role; a system-level grant has its own table below.
 */
export const PROJECT_FIELD_POLICY: Readonly<Record<string, readonly string[]>> = {
  'member:read': MEMBER_PUBLIC_FIELDS,
  'member:update': ['roleId'],
};

/** Properties of a `user` record that its owner, or a holder of `user:update`, may change through the profile update. */
export const USER_PROFILE_FIELDS = ['username', 'email', 'phone', 'secondaryPhone', 'password'] as const;

export const SYSTEM_FIELD_POLICY: Readonly<Record<string, readonly string[]>> = {
  'user:update': ['isActive', 'systemRoleId', ...USER_PROFILE_FIELDS],
};

/** Marker `permittedFieldsOf` returns for a rule that has no field restriction. */
export const ALL_FIELDS = '*';

/** The `status` of a document that has been approved: from then on it can only be read. */
export const DOCUMENT_APPROVED_STATUS = 'approved';

/**
 * What a grant held through the predefined project role `owner` is narrowed to: the holder's own records. The
 * role's stored permissions say *what* an owner may do; this says on *which records*. A permission the table does
 * not list gives an owner nothing (fail closed). Properties a record must carry for the rules to match:
 *
 *   parcel      `ownerUserIds`  ids of the users that hold a share in the parcel
 *   ownership   `ownerUserId`   the user that holds the share
 *   document    `ownerUserId`   the user whose owner record the document belongs to, and
 *               `status`        approved documents are read-only; any other status may also be created, edited and deleted
 *
 * The `document` entity does not exist yet; this is the contract it has to meet.
 */
export function ownerRecordConditions(
  { resource, action }: PermissionRef,
  userId: string,
): MongoQuery | null {
  switch (resource) {
    case Resource.parcel:
      return action === Action.read ? { ownerUserIds: userId } : null;
    case Resource.ownership:
      return action === Action.read ? { ownerUserId: userId } : null;
    case Resource.document:
      if (action === Action.read) return { ownerUserId: userId };
      if (
        action === Action.create ||
        action === Action.update ||
        action === Action.delete
      )
        return {
          ownerUserId: userId,
          status: { $ne: DOCUMENT_APPROVED_STATUS },
        };
      return null;
    default:
      return null;
  }
}
