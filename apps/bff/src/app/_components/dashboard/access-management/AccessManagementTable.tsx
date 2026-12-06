'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTable, type ColumnDef } from '@tanstack/react-table';
import type {
  Action,
  CreateRoleDto,
  PermissionDefinitionResponseDto,
  PermissionDto,
  Resource,
  RoleResponseDto as Role,
} from '@zaminnegar/api-client';
import { ChevronDown, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { faNum } from '@/app/util';
import { api } from '@/app/_lib/api.client';
import Search from '@/app/_components/dashboard/Search';
import { Dialog } from '@/app/_components/Dialog';
import DialogPopup from '@/app/_components/DeletePopup';
import { useAppForm } from '@/app/_components/form/hooks/form';
import {
  useCreateProjectRoleMutation,
  useDeleteProjectRoleMutation,
  useUpdateProjectRoleMutation,
} from '@/app/features/roles/mutation';
import {
  BASIC_TABLE_FEATURES,
  Table,
  type BasicTableFeatures,
} from '@/app/_components/dashboard/table/Table';

const actionOrder: Action[] = [
  'create',
  'read',
  'update',
  'delete',
  'invite',
  'manage',
];

const actionLabels: Record<Action, string> = {
  create: 'ساختن',
  read: 'مشاهده',
  update: 'ویرایش',
  delete: 'حذف',
  invite: 'دعوت',
  manage: 'مدیریت کامل',
};

const resourceLabels: Record<Resource, string> = {
  project: 'پروژه',
  boundary: 'محدوده',
  region: 'منطقه',
  block: 'بلوک',
  parcel: 'قطعه',
  owner: 'مالک',
  ownership: 'مالکیت',
  member: 'اعضای پروژه',
  role: 'نقش',
  user: 'کاربر',
};

const roleDisplayName = (role: Role) => role.displayName ?? role.name;

interface RoleEditorDialogProps {
  open: boolean;
  role?: Role;
  readOnly?: boolean;
  className?: string;
  permissions: PermissionDefinitionResponseDto[];
  isSaving: boolean;
  permissionsLoading: boolean;
  permissionsError: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (value: CreateRoleDto, role?: Role) => Promise<void>;
}

function RoleEditorDialog({
  open,
  role,
  readOnly = false,
  className,
  permissions,
  isSaving,
  permissionsLoading,
  permissionsError,
  onOpenChange,
  onSave,
}: RoleEditorDialogProps) {
  const formId = useId();
  const [selectedPermissions, setSelectedPermissions] = useState<PermissionDto[]>(
    () =>
      role?.permissions.map(({ resource, action }) => ({ resource, action })) ??
      [],
  );
  const isReadOnly = readOnly || Boolean(role?.isSystem);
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

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: role?.name ?? '',
      description: role?.description ?? '',
    });
    setSelectedPermissions(
      role?.permissions.map(({ resource, action }) => ({ resource, action })) ??
        [],
    );
  }, [form, open, role]);

  const resources = Array.from(
    new Set(permissions.map((permission) => permission.resource)),
  );
  const selectedKeys = new Set(
    selectedPermissions.map(({ resource, action }) => `${resource}:${action}`),
  );
  const permissionsByResource = new Map(
    resources.map((resource) => [
      resource,
      permissions.filter((permission) => permission.resource === resource),
    ]),
  );

  const togglePermission = (permission: PermissionDto, checked: boolean) => {
    setSelectedPermissions((current) => {
      const key = `${permission.resource}:${permission.action}`;
      if (checked) {
        return current.some(
          (item) => `${item.resource}:${item.action}` === key,
        )
          ? current
          : [...current, permission];
      }
      return current.filter(
        (item) => `${item.resource}:${item.action}` !== key,
      );
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={
        role
          ? isReadOnly
            ? `دسترسی‌های نقش: ${roleDisplayName(role)}`
            : 'ویرایش نقش'
          : 'افزودن نقش'
      }
      description={
        isReadOnly
          ? role?.isSystem
            ? 'نقش‌های پیش‌فرض قابل ویرایش نیستند؛ دسترسی‌های آن‌ها را می‌توانید مشاهده کنید.'
            : 'دسترسی‌های این نقش را مشاهده کنید.'
          : 'نام نقش و دسترسی‌های آن را برای این پروژه تنظیم کنید.'
      }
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

          <div className="max-h-[60dvh] space-y-2 overflow-auto rounded-xl border border-border p-3">
            {resources.map((resource) => {
              const resourcePermissions =
                permissionsByResource.get(resource) ?? [];
              const orderedResourcePermissions = [...resourcePermissions].sort(
                (left, right) =>
                  actionOrder.indexOf(left.action) -
                  actionOrder.indexOf(right.action),
              );
              const selectedCount = resourcePermissions.filter((permission) =>
                selectedKeys.has(
                  `${permission.resource}:${permission.action}`,
                ),
              ).length;
              const allSelected =
                resourcePermissions.length > 0 &&
                selectedCount === resourcePermissions.length;
              const partiallySelected =
                selectedCount > 0 && !allSelected;

              return (
                <details
                  key={resource}
                  className="group rounded-xl border border-border bg-background open:bg-surface/50"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-3 [&::-webkit-details-marker]:hidden">
                    <IndeterminateCheckbox
                      checked={allSelected}
                      indeterminate={partiallySelected}
                      disabled={isReadOnly}
                      aria-label={`فعال یا غیرفعال‌کردن همه دسترسی‌های ${resourceLabels[resource]}`}
                      onClick={(event) => event.stopPropagation()}
                      onChange={(checked) => {
                        setSelectedPermissions((current) => {
                          const otherResourcePermissions = current.filter(
                            (permission) => permission.resource !== resource,
                          );
                          return checked
                            ? [
                                ...otherResourcePermissions,
                                ...resourcePermissions.map(
                                  ({ resource: permissionResource, action }) => ({
                                    resource: permissionResource,
                                    action,
                                  }),
                                ),
                              ]
                            : otherResourcePermissions;
                        });
                      }}
                    />
                    <span className="flex-1 font-semibold text-foreground">
                      {resourceLabels[resource]}
                    </span>
                    <span className="text-xs text-text/60">
                      {faNum(selectedCount)} از{' '}
                      {faNum(resourcePermissions.length)}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-text/60 transition-transform group-open:rotate-180"
                    >
                      <ChevronDown/>
                    </span>
                  </summary>
                  <div className="grid gap-2 border-t border-border p-3 sm:grid-cols-2 lg:grid-cols-3">
                    {orderedResourcePermissions.map((permission) => {
                      const permissionIsSelected = selectedKeys.has(
                        `${resource}:${permission.action}`,
                      );
                      return (
                        <label
                          key={permission.action}
                          title={permission.description}
                          className="flex cursor-pointer items-start gap-3 rounded-lg bg-surface px-3 py-3 text-sm transition hover:bg-surface-muted disabled:cursor-not-allowed"
                        >
                          <input
                            type="checkbox"
                            checked={permissionIsSelected}
                            disabled={isReadOnly}
                            onChange={(event) =>
                              togglePermission(
                                {
                                  resource,
                                  action: permission.action,
                                },
                                event.target.checked,
                              )
                            }
                            aria-label={`${resourceLabels[resource]}: ${actionLabels[permission.action]}`}
                            className="mt-0.5 size-4 shrink-0 accent-action-primary disabled:cursor-not-allowed"
                          />
                          <span className="min-w-0">
                            <span className="block font-medium text-foreground">
                              {actionLabels[permission.action]}
                            </span>
                            <span className="mt-1 block text-xs leading-5 text-text/65">
                              {permission.description}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </details>
              );
            })}
          </div>
        </section>

      </form>
    </Dialog>
  );
}

interface IndeterminateCheckboxProps {
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
  onClick?: React.MouseEventHandler<HTMLInputElement>;
  'aria-label': string;
}

function IndeterminateCheckbox({
  checked,
  indeterminate,
  disabled,
  onChange,
  onClick,
  'aria-label': ariaLabel,
}: IndeterminateCheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <input
      ref={inputRef}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      onChange={(event) => onChange(event.target.checked)}
      className="size-4 shrink-0 accent-action-primary disabled:cursor-not-allowed"
    />
  );
}

export default function AccessManagementTable({permission}: {permission: {create: boolean, update: boolean, delete: boolean, read: boolean}}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<Role>();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isRoleReadOnly, setIsRoleReadOnly] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<Role>();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editorSession, setEditorSession] = useState(0);

  const currentUserQuery = api.get('/auth/me').queryOptions;
  const {
    data: currentUser,
    isPending: isCurrentUserPending,
    isError: isCurrentUserError,
  } = useQuery(currentUserQuery);
  const projectId = currentUser?.activeProjectId;

  const rolesQuery = api.get('/project/roles').queryOptions;
  const {
    data: roles,
    isPending: areRolesPending,
    isError: areRolesError,
  } = useQuery({ ...rolesQuery, enabled: Boolean(projectId) });

  const permissionsQuery = api.get('/permissions').queryOptions;
  const {
    data: allPermissions,
    isPending: arePermissionsPending,
    isError: arePermissionsError,
  } = useQuery(permissionsQuery);
  const permissions = (allPermissions ?? []).filter(
    (permission) => permission.projectAssignable,
  );
  const createRoleMutation = useCreateProjectRoleMutation();
  const updateRoleMutation = useUpdateProjectRoleMutation();
  const deleteRoleMutation = useDeleteProjectRoleMutation();
  const isSaving =
    createRoleMutation.isPending || updateRoleMutation.isPending;

  const filteredRoles = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return (roles ?? []).filter((role) =>
      `${roleDisplayName(role)} ${role.name} ${role.description}`
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [roles, search]);

  const columns: ColumnDef<BasicTableFeatures, Role>[] = [
    {
      accessorKey: 'name',
      header: 'نام نقش',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-primary">          {roleDisplayName(row.original)}</span>
          {row.original.isSystem && (
            <span className="rounded-full bg-surface-muted px-2 py-1 text-[11px] text-text">
              پیش‌فرض
            </span>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'description',
      header: 'توضیحات',
      cell: ({ getValue }) => (
        <span className="line-clamp-2 text-text/75">
          {getValue<string>() || '—'}
        </span>
      ),
    },
    {
      id: 'permissionsCount',
      accessorFn: (role) => role.permissions.length,
      header: 'تعداد دسترسی‌ها',
      cell: ({ getValue }) => (
        <span>{faNum(getValue<number>())}</span>
      ),
    },
  ];

  (permission.update || permission.delete || permission.read) &&
  columns.push({
      id: 'actions',
      header: 'عملیات',
      enableSorting: false,
      cell: ({ row }) => {
        const role = row.original;
        return (
          <div className="flex items-center justify-start gap-2.5">
            <button
              type="button"
              title={`مشاهده دسترسی‌های نقش ${roleDisplayName(role)}`}
              onClick={() => {
                setSelectedRole(role);
                setIsRoleReadOnly(true);
                setEditorSession((current) => current + 1);
                setIsDialogOpen(true);
              }}
              className="rounded-xl p-3 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer bg-surface-muted/60 hover:bg-surface-muted-hover/70"
            >
              <Eye size={17} />
              <span>مشاهده دسترسی‌ها</span>
            </button>

            {permission.update && (
            <button
              type="button"
              title={`ویرایش نقش ${roleDisplayName(role)}`}
              disabled={role.isSystem}
              onClick={() => {
                setSelectedRole(role);
                setIsRoleReadOnly(false);
                setEditorSession((current) => current + 1);
                setIsDialogOpen(true);
              }}
              className="rounded-xl p-3 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer bg-surface-muted/60 hover:bg-surface-muted-hover/70 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Pencil size={17} />
              <span>ویرایش</span>
            </button>
            )}
            {permission.delete && (
            <button
              type="button"
              title={`حذف نقش ${roleDisplayName(role)}`}
              disabled={role.isSystem}
              onClick={() => {
                setRoleToDelete(role);
                setIsDeleteDialogOpen(true);
              }}
              className="rounded-xl p-3 text-action-error bg-action-error/10 dark:bg-action-error/70 dark:text-current dark:hover:bg-action-error-hover hover:bg-action-error/20 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={17} />
              <span>حذف</span>
            </button>
            )}
          </div>
        );
      },
    })

  const table = useTable({
    features: BASIC_TABLE_FEATURES,
    columns,
    data: filteredRoles,
  });

  const openCreateDialog = () => {
    setSelectedRole(undefined);
    setIsRoleReadOnly(false);
    setEditorSession((current) => current + 1);
    setIsDialogOpen(true);
  };

  const handleSave = async (
    value: CreateRoleDto,
    role?: Role,
  ) => {
    if (!projectId) {
      toast.error('پروژهٔ فعالی برای مدیریت نقش‌ها انتخاب نشده است.');
      return;
    }

    const result = role
      ? await updateRoleMutation.mutateAsync({
          projectId,
          roleId: role.id,
          value,
        })
      : await createRoleMutation.mutateAsync({ projectId, value });

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    await queryClient.invalidateQueries({ queryKey: rolesQuery.queryKey });
    setIsDialogOpen(false);
    setSelectedRole(undefined);
    toast.success(role ? 'نقش با موفقیت ویرایش شد.' : 'نقش با موفقیت ایجاد شد.');
  };

  const handleDeleteRole = async () => {
    if (!projectId || !roleToDelete) {
      const error = new Error('اطلاعات نقش یا پروژه برای حذف در دسترس نیست.');
      toast.error(error.message);
      throw error;
    }

    const result = await deleteRoleMutation.mutateAsync({
      projectId,
      roleId: roleToDelete.id,
    });
    if (!result.success) {
      toast.error(result.message);
      throw new Error(result.message);
    }

    await queryClient.invalidateQueries({ queryKey: rolesQuery.queryKey });
    setRoleToDelete(undefined);
    toast.success('نقش با موفقیت حذف شد.');
  };

  const isPending = isCurrentUserPending || areRolesPending;
  const isError = isCurrentUserError || areRolesError;

  return (
    <>
      <div className="space-y-4">
        <Search onSearch={setSearch} />
        {isCurrentUserError ? (
          <p className="py-10 text-center text-action-error">
            خطا در دریافت اطلاعات حساب کاربری
          </p>
        ) : !isCurrentUserPending && !projectId ? (
          <p className="rounded-2xl bg-background px-5 py-10 text-center text-text">
            برای مشاهده و مدیریت نقش‌ها، ابتدا یک پروژه انتخاب کنید.
          </p>
        ) : isError ? (
          <p className="py-10 text-center text-action-error">
            خطا در دریافت فهرست نقش‌های پروژه
          </p>
        ) : (
          <Table table={table} isLoading={isPending} />
        )}

        {arePermissionsError && (
          <p className="text-sm text-action-error">
            دریافت فهرست دسترسی‌ها با خطا مواجه شد.
          </p>
        )}
        {permission.create && (
        <button
          type="button"
          title="افزودن نقش"
          onClick={openCreateDialog}
          disabled={!projectId}
          className="fixed bottom-15 left-4 cursor-pointer rounded-full bg-action-primary p-4 shadow-lg shadow-action-primary-hover/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="text-black-fixed" />
        </button>
        )}

        <RoleEditorDialog
          key={editorSession}
          open={isDialogOpen}
          role={selectedRole}
          readOnly={isRoleReadOnly}
          className="sm:w-[calc(100%-2rem)] sm:max-w-7xl sm:p-8"
          permissions={permissions}
          isSaving={isSaving}
          permissionsLoading={arePermissionsPending}
          permissionsError={arePermissionsError}
          onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) {
              setSelectedRole(undefined);
              setIsRoleReadOnly(false);
            }
          }}
          onSave={handleSave}
        />

        {permission.delete && (
        <DialogPopup
          open={isDeleteDialogOpen}
          onOpenChange={(open) => {
            setIsDeleteDialogOpen(open);
            if (!open) setRoleToDelete(undefined);
          }}
          title="حذف نقش"
          description={`آیا از حذف نقش «${roleToDelete ? roleDisplayName(roleToDelete) : ''}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`}
          confirmText="حذف نقش"
          isLoading={deleteRoleMutation.isPending}
          onConfirm={handleDeleteRole}
        />
        )}
      </div>
    </>
  );
}
