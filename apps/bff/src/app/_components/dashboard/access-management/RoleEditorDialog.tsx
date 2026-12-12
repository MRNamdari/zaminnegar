'use client';

import { useId, useState } from 'react';
import type {
  Action,
  CreateRoleDto,
  PermissionDefinitionResponseDto,
  PermissionDto,
  Resource,
  RoleResponseDto,
  Target,
} from '@zaminnegar/api-client';
import { ChevronDown } from 'lucide-react';
import { faNum } from '@/app/util';
import { Dialog } from '@/app/_components/Dialog';
import { useAppForm } from '@/app/_components/form/hooks/form';
import {
  actionLabels,
  actionOrder,
  resourceLabels,
  roleDisplayName,
  targetDescriptions,
  targetLabels,
} from './permission-display';

interface RoleEditorDialogProps {
  open: boolean;
  role?: RoleResponseDto;
  readOnly?: boolean;
  className?: string;
  permissions: PermissionDefinitionResponseDto[];
  grantablePermissions: PermissionDefinitionResponseDto[];
  isSaving: boolean;
  permissionsLoading: boolean;
  permissionsError: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (value: CreateRoleDto, role?: RoleResponseDto) => Promise<void>;
}

interface PermissionActionEditorProps {
  resource: Resource;
  action: Action;
  permissions: PermissionDefinitionResponseDto[];
  selectedPermissions: readonly PermissionDto[];
  disabled: boolean;
  onToggle: (permission: PermissionDto, checked: boolean) => void;
}

const targetOrder: Target[] = ['own', 'others', 'any'];

/**
 * Renders independently selectable targets for one resource/action pair.
 */
function PermissionActionEditor({
  resource,
  action,
  permissions,
  selectedPermissions,
  disabled,
  onToggle,
}: PermissionActionEditorProps) {
  const selectedTargets = new Set(
    selectedPermissions
      .filter(
        (permission) =>
          permission.resource === resource && permission.action === action,
      )
      .map((permission) => permission.target),
  );
  const orderedPermissions = [...permissions].sort(
    (left, right) =>
      targetOrder.indexOf(left.target) - targetOrder.indexOf(right.target),
  );

  return (
    <div className="grid gap-3 rounded-lg bg-surface px-3 py-3">
      <div>
        <span className="block font-medium text-foreground">
          {actionLabels[action]}
        </span>
        {permissions[0]?.description && (
          <span className="mt-1 block text-xs leading-5 text-text/65">
            {permissions[0].description}
          </span>
        )}
      </div>
      <div
        className="grid gap-2 sm:grid-cols-2"
        role="group"
        aria-label={`${resourceLabels[resource]}: ${actionLabels[action]}`}
      >
        {orderedPermissions.map((permission) => (
          <label
            key={permission.target}
            className="flex cursor-pointer items-start gap-3 rounded-lg border border-border/70 px-3 py-2 text-sm transition hover:bg-surface-muted has-[:checked]:border-action-primary has-[:checked]:bg-action-primary/10"
          >
            <input
              type="checkbox"
              checked={selectedTargets.has(permission.target)}
              disabled={disabled}
              onChange={(event) =>
                onToggle(
                  {
                    resource,
                    action,
                    target: permission.target,
                  },
                  event.target.checked,
                )
              }
              aria-label={`${resourceLabels[resource]}: ${actionLabels[action]}: ${targetLabels[permission.target]}`}
              className="mt-0.5 size-4 shrink-0 accent-action-primary disabled:cursor-not-allowed"
            />
            <span className="min-w-0">
              <span className="block font-medium text-foreground">
                {targetLabels[permission.target]}
              </span>
              <span className="mt-1 block text-xs leading-5 text-text/65">
                {targetDescriptions[permission.target]}
              </span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

interface PermissionResourceSectionProps {
  resource: Resource;
  permissions: PermissionDefinitionResponseDto[];
  selectedPermissions: readonly PermissionDto[];
  disabled: boolean;
  onToggle: (permission: PermissionDto, checked: boolean) => void;
}

/**
 * Groups one resource's definitions by action and displays its selected grant count.
 */
function PermissionResourceSection({
  resource,
  permissions,
  selectedPermissions,
  disabled,
  onToggle,
}: PermissionResourceSectionProps) {
  const permissionsByAction = new Map<
    Action,
    PermissionDefinitionResponseDto[]
  >();
  for (const permission of permissions) {
    const actionPermissions = permissionsByAction.get(permission.action) ?? [];
    actionPermissions.push(permission);
    permissionsByAction.set(permission.action, actionPermissions);
  }

  const selectedCount = selectedPermissions.filter(
    (permission) => permission.resource === resource,
  ).length;
  const actions = [...permissionsByAction.keys()].sort(
    (left, right) => actionOrder.indexOf(left) - actionOrder.indexOf(right),
  );

  return (
    <details className="group rounded-xl border border-border bg-background open:bg-surface/50">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="flex-1 font-semibold text-foreground">
          {resourceLabels[resource]}
        </span>
        <span className="text-xs text-text/60">
          {faNum(selectedCount)} دسترسی
        </span>
        <span
          aria-hidden="true"
          className="text-text/60 transition-transform group-open:rotate-180"
        >
          <ChevronDown />
        </span>
      </summary>
      <div className="grid gap-2 border-t border-border p-3">
        {actions.map((action) => (
          <PermissionActionEditor
            key={action}
            resource={resource}
            action={action}
            permissions={permissionsByAction.get(action) ?? []}
            selectedPermissions={selectedPermissions}
            disabled={disabled}
            onToggle={onToggle}
          />
        ))}
      </div>
    </details>
  );
}

/**
 * Edits a project role's details and permission targets, or displays them read-only.
 */
export default function RoleEditorDialog({
  open,
  role,
  readOnly = false,
  className,
  permissions,
  grantablePermissions,
  isSaving,
  permissionsLoading,
  permissionsError,
  onOpenChange,
  onSave,
}: RoleEditorDialogProps) {
  const formId = useId();
  const [selectedPermissions, setSelectedPermissions] = useState<
    PermissionDto[]
  >(
    () =>
      role?.permissions.map(({ resource, action, target }) => ({
        resource,
        action,
        target,
      })) ?? [],
  );
  const isReadOnly = readOnly || Boolean(role?.isSystem);
  const visiblePermissions = isReadOnly ? permissions : grantablePermissions;
  const permissionsByResource = new Map<
    Resource,
    PermissionDefinitionResponseDto[]
  >();

  for (const permission of visiblePermissions) {
    const resourcePermissions =
      permissionsByResource.get(permission.resource) ?? [];
    resourcePermissions.push(permission);
    permissionsByResource.set(permission.resource, resourcePermissions);
  }

  const form = useAppForm({
    defaultValues: {
      name: role?.name ?? '',
      description: role?.description ?? '',
    },
    onSubmit: async ({ value }) => {
      if (isReadOnly || permissionsLoading || permissionsError) return;
      await onSave(
        {
          ...value,
          name: value.name.trim(),
          description: value.description.trim(),
          permissions: selectedPermissions,
        },
        role,
      );
    },
  });

  const togglePermission = (permission: PermissionDto, checked: boolean) => {
    setSelectedPermissions((current) => {
      const matchesPermission = (item: PermissionDto) =>
        item.resource === permission.resource &&
        item.action === permission.action &&
        item.target === permission.target;

      if (checked) {
        return current.some(matchesPermission)
          ? current
          : [...current, permission];
      }

      return current.filter((item) => !matchesPermission(item));
    });
  };

  const title = role
    ? isReadOnly
      ? `دسترسی‌های نقش: ${roleDisplayName(role)}`
      : 'ویرایش نقش'
    : 'افزودن نقش';
  const description = isReadOnly
    ? role?.isSystem
      ? 'نقش‌های پیش‌فرض قابل ویرایش نیستند؛ دسترسی‌های آن‌ها را می‌توانید مشاهده کنید.'
      : 'دسترسی‌های این نقش را مشاهده کنید.'
    : 'نام نقش و دسترسی‌های آن را برای این پروژه تنظیم کنید.';
  const resources = [...permissionsByResource.keys()];

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      className={className}
      formId={formId}
      footer={
        isReadOnly ? undefined : (
          <button
            type="submit"
            form={formId}
            disabled={isSaving || permissionsLoading || permissionsError}
            className="w-full rounded-lg bg-action-primary p-4 font-medium text-dark hover:bg-action-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving
              ? role
                ? 'در حال ذخیره...'
                : 'در حال ثبت...'
              : role
                ? 'ذخیره تغییرات'
                : 'ایجاد نقش'}
          </button>
        )
      }
    >
      <form
        id={formId}
        className="space-y-5"
        dir="rtl"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
      >
        <div className="flex flex-col gap-4">
          <form.AppField name="name">
            {(field) => (
              <field.TextField
                label="نام نقش"
                placeholder="مثلاً: نقشه‌بردار"
                disabled={isReadOnly}
              />
            )}
          </form.AppField>
          <form.AppField name="description">
            {(field) => (
              <field.TextareaField
                label="توضیحات"
                placeholder="توضیح کوتاهی درباره نقش"
                disabled={isReadOnly}
              />
            )}
          </form.AppField>
        </div>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-foreground">دسترسی‌ها</h3>
              <p className="mt-1 text-xs text-text/65">
                دسترسی‌های فعال برای این نقش را انتخاب کنید.
              </p>
            </div>
            <span className="rounded-full bg-action-primary/15 px-3 py-1 text-xs font-medium text-foreground">
              {faNum(selectedPermissions.length)} دسترسی
            </span>
          </div>

          {permissionsError && (
            <p className="text-sm text-action-error" role="alert">
              دریافت فهرست دسترسی‌ها ناموفق بود. لطفاً صفحه را تازه‌سازی کنید.
            </p>
          )}
          {permissionsLoading && (
            <p className="text-sm text-text/65" role="status">
              در حال دریافت فهرست دسترسی‌ها...
            </p>
          )}

          <div className="space-y-2 rounded-xl border border-border p-3">
            {resources.map((resource) => (
              <PermissionResourceSection
                key={resource}
                resource={resource}
                permissions={permissionsByResource.get(resource) ?? []}
                selectedPermissions={selectedPermissions}
                disabled={isReadOnly}
                onToggle={togglePermission}
              />
            ))}
          </div>
        </section>
      </form>
    </Dialog>
  );
}
