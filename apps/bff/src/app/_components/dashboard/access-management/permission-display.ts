import type {
  Action,
  PermissionDefinitionResponseDto,
  PermissionDto,
  Resource,
  RoleResponseDto,
  Target,
} from '@zaminnegar/api-client';

export const actionOrder: Action[] = [
  'create',
  'read',
  'update',
  'delete',
  'invite',
  'manage',
];

export const actionLabels: Record<Action, string> = {
  create: 'ساختن',
  read: 'مشاهده',
  update: 'ویرایش',
  delete: 'حذف',
  invite: 'دعوت',
  manage: 'مدیریت کامل',
};

export const resourceLabels: Record<Resource, string> = {
  project: 'پروژه',
  boundary: 'محدوده',
  region: 'منطقه',
  block: 'بلوک',
  parcel: 'قطعه',
  owner: 'مالک',
  ownership: 'مالکیت',
  document: 'سند مالکیت',
  member: 'اعضای پروژه',
  role: 'نقش',
  user: 'کاربر',
  audit: 'گزارش تغییرات',
  ticket: 'پیام ها'
};

export const targetLabels: Record<Target, string> = {
  own: 'سوابق خود کاربر',
  others: 'سوابق دیگران',
  any: 'همه سوابق',
};

export const targetDescriptions: Record<Target, string> = {
  own: 'موارد مربوط به شما',
  others: 'موارد مربوط به دیگران',
  any: 'همه موارد',
};

/**
 * Determines whether an actor's grant covers a permission target.
 *
 * @param heldTarget The target held by the actor.
 * @param requestedTarget The target the actor wants to grant.
 */
function targetCovers(heldTarget: Target, requestedTarget: Target): boolean {
  return heldTarget === 'any' || heldTarget === requestedTarget;
}

/**
 * Checks both project-role eligibility and the actor's authority to grant a permission.
 *
 * @param permission Permission definition being considered.
 * @param heldPermissions Permissions held by the actor in the project or system-wide.
 */
export function canGrantPermission(
  permission: PermissionDefinitionResponseDto,
  heldPermissions: readonly PermissionDto[],
): boolean {
  return (
    permission.projectAssignable &&
    heldPermissions.some(
      (held) =>
        held.resource === permission.resource &&
        (held.action === permission.action || held.action === 'manage') &&
        targetCovers(held.target, permission.target),
    )
  );
}

/**
 * Returns a role's localized display name when one is defined.
 *
 * @param role Role to label.
 */
export function roleDisplayName(role: RoleResponseDto): string {
  return role.displayName ?? role.name;
}
