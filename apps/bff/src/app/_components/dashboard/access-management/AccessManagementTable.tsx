'use client';

import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTable, type ColumnDef } from '@tanstack/react-table';
import type {
  CreateRoleDto,
  RoleResponseDto as Role,
} from '@zaminnegar/api-client';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { faNum } from '@/app/util';
import { api } from '@/app/_lib/api.client';
import Search from '@/app/_components/dashboard/Search';
import DialogPopup from '@/app/_components/DeletePopup';
import {
  BASIC_TABLE_FEATURES,
  Table,
  type BasicTableFeatures,
} from '@/app/_components/dashboard/table/Table';
import type { DashboardTableProps } from '@/app/_components/dashboard/table/dashboard-table-props';
import { useDashboardTableQueryState } from '@/app/_components/dashboard/table/use-dashboard-table-query-state';
import {
  useCreateProjectRoleMutation,
  useDeleteProjectRoleMutation,
  useUpdateProjectRoleMutation,
} from '@/app/features/roles/mutation';
import RoleEditorDialog from './RoleEditorDialog';
import { canGrantPermission, roleDisplayName } from './permission-display';

type AccessManagementTableProps = DashboardTableProps<{
  create: boolean;
  update: boolean;
  delete: boolean;
  read: boolean;
}>;

interface RoleActionsProps {
  role: Role;
  canUpdate: boolean;
  canDelete: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Renders the actions available for a role, disabling mutations for predefined roles.
 */
function RoleActions({
  role,
  canUpdate,
  canDelete,
  onView,
  onEdit,
  onDelete,
}: RoleActionsProps) {
  return (
    <div className="flex items-center justify-start gap-2.5">
      <button
        type="button"
        title={`مشاهده دسترسی‌های نقش ${roleDisplayName(role)}`}
        onClick={onView}
        className="flex cursor-pointer items-center gap-3 rounded-xl bg-surface-muted/60 p-3 text-sm font-normal transition duration-300 hover:bg-surface-muted-hover/70"
      >
        <Eye size={17} />
        <span>مشاهده دسترسی‌ها</span>
      </button>

      {canUpdate && (
        <button
          type="button"
          title={`ویرایش نقش ${roleDisplayName(role)}`}
          disabled={role.isSystem}
          onClick={onEdit}
          className="flex cursor-pointer items-center gap-3 rounded-xl bg-surface-muted/60 p-3 text-sm font-normal transition duration-300 hover:bg-surface-muted-hover/70 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Pencil size={17} />
          <span>ویرایش</span>
        </button>
      )}

      {canDelete && (
        <button
          type="button"
          title={`حذف نقش ${roleDisplayName(role)}`}
          disabled={role.isSystem}
          onClick={onDelete}
          className="flex cursor-pointer items-center gap-3 rounded-xl bg-action-error/10 p-3 text-sm font-normal text-action-error transition duration-300 hover:bg-action-error/20 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-action-error/70 dark:text-current dark:hover:bg-action-error-hover"
        >
          <Trash2 size={17} />
          <span>حذف</span>
        </button>
      )}
    </div>
  );
}

/**
 * Lists project roles and provides permission-aware role management dialogs.
 */
export default function AccessManagementTable({
  page: initialPage,
  limit: initialLimit,
  search: initialSearch,
  permission,
}: AccessManagementTableProps) {
  const queryClient = useQueryClient();
  const [{ page, limit, search }, setQueryParams] =
    useDashboardTableQueryState({
      page: initialPage,
      limit: initialLimit,
      search: initialSearch,
    });
  const [selectedRole, setSelectedRole] = useState<Role>();
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isEditorReadOnly, setIsEditorReadOnly] = useState(false);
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
    data: permissionDefinitions,
    isPending: arePermissionsPending,
    isError: arePermissionsError,
  } = useQuery(permissionsQuery);
  const permissions = useMemo(
    () => permissionDefinitions ?? [],
    [permissionDefinitions],
  );

  const heldPermissions = useMemo(() => {
    const membership = currentUser?.memberships.find(
      (item) => item.projectId === projectId,
    );
    return [
      ...(currentUser?.systemPermissions ?? []),
      ...(membership?.permissions ?? []),
    ];
  }, [currentUser, projectId]);

  const grantablePermissions = useMemo(
    () =>
      permissions.filter((permission) =>
        canGrantPermission(permission, heldPermissions),
      ),
    [heldPermissions, permissions],
  );

  const createRoleMutation = useCreateProjectRoleMutation();
  const updateRoleMutation = useUpdateProjectRoleMutation();
  const deleteRoleMutation = useDeleteProjectRoleMutation();
  const isSaving = createRoleMutation.isPending || updateRoleMutation.isPending;

  const filteredRoles = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return (roles ?? []).filter((role) =>
      `${roleDisplayName(role)} ${role.name} ${role.description}`
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [roles, search]);
  const pagedRoles = useMemo(
    () => filteredRoles.slice((page - 1) * limit, page * limit),
    [filteredRoles, limit, page],
  );

  const openEditor = (role?: Role, readOnly = false) => {
    setSelectedRole(role);
    setIsEditorReadOnly(readOnly);
    setEditorSession((current) => current + 1);
    setIsEditorOpen(true);
  };

  const handleSave = async (value: CreateRoleDto, role?: Role) => {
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
    setIsEditorOpen(false);
    setSelectedRole(undefined);
    toast.success(
      role ? 'نقش با موفقیت ویرایش شد.' : 'نقش با موفقیت ایجاد شد.',
    );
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

  const columns: ColumnDef<BasicTableFeatures, Role>[] = [
    {
      accessorKey: 'name',
      header: 'نام نقش',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-primary">
            {roleDisplayName(row.original)}
          </span>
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
      cell: ({ getValue }) => <span>{faNum(getValue<number>())}</span>,
    },
  ];

  if (permission.update || permission.delete || permission.read) {
    columns.push({
      id: 'actions',
      header: 'عملیات',
      enableSorting: false,
      cell: ({ row }) => {
        const role = row.original;
        return (
          <RoleActions
            role={role}
            canUpdate={permission.update}
            canDelete={permission.delete}
            onView={() => openEditor(role, true)}
            onEdit={() => openEditor(role)}
            onDelete={() => {
              setRoleToDelete(role);
              setIsDeleteDialogOpen(true);
            }}
          />
        );
      },
    });
  }

  const table = useTable({
    features: BASIC_TABLE_FEATURES,
    columns,
    data: pagedRoles,
  });

  const isPending = isCurrentUserPending || areRolesPending;
  const hasError = isCurrentUserError || areRolesError;

  return (
    <div className="space-y-4">
      <Search
        key={search}
        initialValue={search}
        onSearch={(value) => void setQueryParams({ search: value, page: 1 })}
      />
      {isCurrentUserError ? (
        <p className="py-10 text-center text-action-error">
          خطا در دریافت اطلاعات حساب کاربری
        </p>
      ) : !isCurrentUserPending && !projectId ? (
        <p className="rounded-2xl bg-background px-5 py-10 text-center text-text">
          برای مشاهده و مدیریت نقش‌ها، ابتدا یک پروژه انتخاب کنید.
        </p>
      ) : hasError ? (
        <p className="py-10 text-center text-action-error">
          خطا در دریافت فهرست نقش‌های پروژه
        </p>
      ) : (
        <Table
          table={table}
          isLoading={isPending}
          onPageChange={(nextPage) =>
            void setQueryParams({ page: nextPage })
          }
          pagination={{
            page,
            limit,
            total: filteredRoles.length,
            itemLabel: 'نقش',
          }}
        />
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
          onClick={() => openEditor()}
          disabled={!projectId}
          className="fixed bottom-15 left-4 cursor-pointer rounded-full bg-action-primary p-4 shadow-lg shadow-action-primary-hover/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="text-black-fixed" />
        </button>
      )}

      <RoleEditorDialog
        key={editorSession}
        open={isEditorOpen}
        role={selectedRole}
        readOnly={isEditorReadOnly}
        className="sm:w-[calc(100%-2rem)] sm:max-w-7xl sm:p-8"
        permissions={permissions}
        grantablePermissions={grantablePermissions}
        isSaving={isSaving}
        permissionsLoading={arePermissionsPending}
        permissionsError={arePermissionsError}
        onOpenChange={(open) => {
          setIsEditorOpen(open);
          if (!open) {
            setSelectedRole(undefined);
            setIsEditorReadOnly(false);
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
  );
}
