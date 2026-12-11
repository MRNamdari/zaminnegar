import type { ForcedSubject, MongoAbility, MongoQuery, RawRuleFrom } from '@casl/ability';
import { Action, Resource, type PermissionRef } from '../permissions';

/** CASL subject types are the resource names: `'parcel'`, `'member'`, ... */
export type SubjectName = `${Resource}`;

/** A subject is a type name (rule lookup) or an instance tagged with its type (condition evaluation). */
export type AppSubject = SubjectName | ForcedSubject<SubjectName>;

export type AppAbility = MongoAbility<[Action, AppSubject]>;

/** A rule as plain data: `{ action, subject, fields?, conditions? }`. */
export type AppRule = RawRuleFrom<[Action, SubjectName], MongoQuery>;

/** Properties of `member` records that a project role's `others` grant may read. Contact details are never part of it. */
export const MEMBER_PUBLIC_FIELDS = ['projectId', 'userId', 'username', 'roleId', 'roleName', 'roleDisplayName', 'roleIsSystem', 'createdAt', 'updatedAt'] as const;

/** Properties of a `user` record that its owner, or a holder of `user:update`, may change through the profile update. */
export const USER_PROFILE_FIELDS = ['username', 'email', 'phone', 'secondaryPhone', 'password'] as const;

/**
 * Attribute-level limits, keyed by `resource:action:target` or, as a fallback for every target, `resource:action`. A
 * grant without an entry covers every field. `PROJECT_FIELD_POLICY` applies to grants of project roles,
 * `SYSTEM_FIELD_POLICY` to grants of system roles.
 */
export type FieldPolicy = Readonly<Record<string, readonly string[]>>;

export const PROJECT_FIELD_POLICY: FieldPolicy = {
  'member:read:others': MEMBER_PUBLIC_FIELDS,
  'member:update': ['roleId'],
};

export const SYSTEM_FIELD_POLICY: FieldPolicy = {
  'user:update:own': USER_PROFILE_FIELDS,
  'user:update:any': ['isActive', 'systemRoleId', ...USER_PROFILE_FIELDS],
};

/** The `status` of a document that has been approved: from then on its owner can only read it. */
export const DOCUMENT_APPROVED_STATUS = 'approved';

/** Marker `permittedFieldsOf` returns for a rule that has no field restriction. */
export const ALL_FIELDS = '*';
