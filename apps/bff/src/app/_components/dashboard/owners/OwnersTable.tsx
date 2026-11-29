'use client';

import { useState } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useTable, type ColumnDef } from '@tanstack/react-table';

import type {
  OwnerResponseDto as Owner,
  UpdateOwnerDto,
} from '@zaminnegar/api-client';

import { api } from '@/app/_lib/api.client';

import {
  Table,
  BASIC_TABLE_FEATURES,
  type BasicTableFeatures,
} from '../table/Table';

import Search from '@/app/_components/dashboard/Search';
import { Pencil, Trash2 } from 'lucide-react';
import {
  useDeleteOwnerMutation,
  useUpdateOwnerMutation,
} from '@/app/features/owners/mutation';
import DialogPopup from '../../DeletePopup';
import { toast } from 'react-toastify';
import { Dialog } from '../../Dialog';
import OwnersUpdateForm from './owners-forms/OwnersUpdateForm';
import { fromSafePromise } from 'neverthrow';

// ========================================
// Component
// ========================================

export default function OwnersTable() {
  const queryClient = useQueryClient();
  // ========================================
  // States
  // ========================================

  const [search, setSearch] = useState('');

  const [selectedOwner, setSelectedOwner] = useState<Owner>();

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // ========================================
  // Query
  // ========================================

  // Fetches the owners list from the API.
  // Replace this endpoint if your backend uses a different owners route.
  const ownersQuery = api.get('/owners').queryOptions;

  const {
    data: owners,
    isPending,
    isError,
  } = useQuery({
    ...ownersQuery,
  });

  // ========================================
  // Mutations
  // ========================================

  const deleteOwnerMutation = useDeleteOwnerMutation();
  const updateOwnerMutation = useUpdateOwnerMutation();

  // ========================================
  // Dialog Handlers
  // ========================================

  const handleEditOwner = (owner: Owner) => {
    setSelectedOwner(owner);
    setIsEditDialogOpen(true);
  };

  const handleDeleteOwner = (owner: Owner) => {
    setSelectedOwner(owner);
    setIsDeleteDialogOpen(true);
  };

  const handleCloseDeleteDialog = (open: boolean) => {
    setIsDeleteDialogOpen(open);
    if (!open) {
      setSelectedOwner(undefined);
    }
  };

  // ========================================
  // Owner Handlers
  // ========================================

  const handleConfirmDelete = async () => {
    if (!selectedOwner) return;

    const res = await fromSafePromise(
      deleteOwnerMutation.mutateAsync(selectedOwner.id),
    );

    if (res.isOk()) {
      await fromSafePromise(
        queryClient.invalidateQueries({
          queryKey: ownersQuery.queryKey,
        }),
      );

      toast.success('پروژه با موفقیت حذف شد');
    } else {
      toast.error('حذف پروژه با خطا مواجه شد');
    }
  };
  const handleUpdateOwner = async (value: UpdateOwnerDto) => {
    if (!selectedOwner) return;

    const res = await fromSafePromise(
      updateOwnerMutation.mutateAsync({
        id: selectedOwner.id,
        value,
      }),
    );

    if (res.isOk()) {
      await fromSafePromise(
        queryClient.invalidateQueries({
          queryKey: ownersQuery.queryKey,
        }),
      );

      setIsEditDialogOpen(false);
      setSelectedOwner(undefined);

      toast.success('مالک با موفقیت ویرایش شد');
    } else {
      console.error('خطا در ویرایش مالک:', res.error);
      toast.error('ویرایش مالک با خطا مواجه شد');
    }
  };

  // ========================================
  // Data Filtering
  // ========================================

  // Filters owners by name, national ID, or phone number.
  const query = search.trim().toLocaleLowerCase();

  const filteredOwners = (owners?.items ?? []).filter((owner) => {
    return (
      owner.name.toLocaleLowerCase().includes(query) ||
      owner.nationalId.includes(query) ||
      owner.phone?.toLocaleLowerCase().includes(query)
    );
  });

  // ========================================
  // Columns
  // ========================================

  const columns: ColumnDef<BasicTableFeatures, Owner>[] = [
    {
      accessorKey: 'name',
      header: 'نام مالک',
      cell: ({ getValue }) => (
        <span className="font-medium text-primary">{getValue<string>()}</span>
      ),
    },
    {
      accessorKey: 'parcelsCount',
      header: 'تعداد قطعات',
      cell: ({ getValue }) => (
        <span>{getValue<number | undefined>() ?? 0}</span>
      ),
    },
    {
      accessorKey: 'totalArea',
      header: 'مساحت کل',
      cell: ({ getValue }) => {
        const area = getValue<number | undefined>();

        return area != null ? `${area.toLocaleString('fa-IR')} متر مربع` : '—';
      },
    },
    {
      accessorKey: 'status',
      header: 'وضعیت مالک',
      cell: ({ getValue }) => {
        const status = getValue<Owner['status']>();

        const statusConfig = {
          pending: {
            label: 'در انتظار تأیید',
            className: 'bg-amber-500/10 text-amber-600',
          },
          active: {
            label: 'فعال',
            className: 'bg-green-500/10 text-green-600',
          },
          inactive: {
            label: 'غیرفعال',
            className: 'bg-red-500/10 text-red-600',
          },
        };

        const config = statusConfig[status];

        return (
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${config.className}`}
          >
            {config.label}
          </span>
        );
      },
    },
    {
      id: 'actions',
      header: 'عملیات',
      enableSorting: false,
      cell: ({ row }) => {
        const owner = row.original;

        return (
          <div className="flex items-center justify-start gap-2.5">
            <button
              type="button"
              title="ویرایش پروژه"
              onClick={() => handleEditOwner(owner)}
              className="rounded-xl p-3 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer bg-surface-muted/60 hover:bg-surface-muted-hover/70"
            >
              <Pencil size={17} />
              <span>ویرایش</span>
            </button>

            <button
              type="button"
              title="حذف پروژه"
              onClick={() => handleDeleteOwner(owner)}
              className="rounded-xl p-3 text-action-error bg-action-error/10 dark:bg-action-error/70 dark:text-current dark:hover:bg-action-error-hover hover:bg-action-error/20 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer"
            >
              <Trash2 size={17} />
              <span>حذف</span>
            </button>
          </div>
        );
      },
    },
  ];

  // ========================================
  // Table
  // ========================================

  const table = useTable({
    features: BASIC_TABLE_FEATURES,
    columns,
    data: filteredOwners,
  });

  // ========================================
  // Render
  // ========================================

  return (
    <div className="space-y-4">
      <Search onSearch={setSearch} />

      {isError ? (
        <div className="py-10 text-center text-red-400">
          خطا در دریافت اطلاعات مالکین
        </div>
      ) : (
        <Table table={table} isLoading={isPending} />
      )}

      {/* Edit Project Dialog */}

      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);

          if (!open) {
            setSelectedOwner(undefined);
          }
        }}
        title="ویرایش مالک"
        description={`ویرایش اطلاعات مالک ${selectedOwner?.name ?? ''}`}
      >
        <OwnersUpdateForm
          owner={selectedOwner}
          onUpdate={handleUpdateOwner}
          isOpen={isEditDialogOpen}
        />
      </Dialog>

      {/* Delete Project Dialog */}
      <DialogPopup
        open={isDeleteDialogOpen}
        onOpenChange={handleCloseDeleteDialog}
        title="حذف مالک"
        description={`آیا از حذف مالک  «${selectedOwner?.name ?? ''}» اطمینان دارید؟`}
        confirmText="حذف مالک"
        isLoading={deleteOwnerMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
