'use client';

import { useState } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useTable, type ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';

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
import type { DashboardTableProps } from '../table/dashboard-table-props';
import { useDashboardTableQueryState } from '../table/use-dashboard-table-query-state';

import Search from '@/app/_components/dashboard/Search';
import { Check, Pencil, Trash2 } from 'lucide-react';
import {
  useDeleteOwnerMutation,
  useUpdateOwnerMutation,
} from '@/app/features/owners/mutation';
import DialogPopup from '../../DeletePopup';
import { toast } from 'react-toastify';
import { Dialog } from '../../Dialog';
import OwnersUpdateForm from './owners-forms/OwnersUpdateForm';
import { fromSafePromise } from 'neverthrow';
import type { OwnerParcelShare } from './owners-forms/OwnerParcelsStep';
import { faNum } from '@/app/util';

// ========================================
// Component
// ========================================

interface OwnersTableProps
  extends DashboardTableProps<{ update: boolean; delete: boolean }> {
  showSearch?: boolean;
  onRowClick?: (owner: Owner) => void;
  selectedOwnerId?: string | null;
}

export default function OwnersTable({
  permission,
  page: initialPage,
  limit: initialLimit,
  search: initialSearch,
  showSearch = true,
  onRowClick,
  selectedOwnerId,
}: OwnersTableProps) {
  const queryClient = useQueryClient();
  const [{ page, limit, search }, setQueryParams] =
    useDashboardTableQueryState({
      page: initialPage,
      limit: initialLimit,
      search: initialSearch,
    });
  // ========================================
  // States
  // ========================================

  const [selectedOwner, setSelectedOwner] = useState<Owner>();

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editStep, setEditStep] = useState<0 | 1>(0);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // ========================================
  // Query
  // ========================================

  // Fetches the owners list from the API.
  // Replace this endpoint if your backend uses a different owners route.
  const ownersQuery = api.get('/owners', {
    query: { search, page, limit },
  }).queryOptions;

  const {
    data: owners,
    isPending,
    isError,
  } = useQuery({
    ...ownersQuery,
  });
  const ownerParcelsQuery = api.get('/owners/{id}/parcels', {
    path: { id: selectedOwner?.id ?? '' },
  }).queryOptions;
  const {
    data: ownerParcels,
    isPending: areOwnerParcelsPending,
    isError: areOwnerParcelsError,
  } = useQuery({
    ...ownerParcelsQuery,
    enabled: isDeleteDialogOpen && Boolean(selectedOwner?.id),
    refetchOnMount: 'always',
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
    setEditStep(0);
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

    if (res.isErr()) {
      console.error('خطا در حذف مالک:', res.error);
      toast.error('حذف مالک با خطا مواجه شد');
      return;
    }

    if (!res.value.success) {
      toast.error(res.value.message || 'حذف مالک با خطا مواجه شد');
      return;
    }

    await queryClient.invalidateQueries({
      queryKey: ownersQuery.queryKey,
      refetchType: 'all',
    });
    setIsDeleteDialogOpen(false);
    setSelectedOwner(undefined);
    toast.success('مالک با موفقیت حذف شد');
  };
  const handleUpdateOwner = async (
    value: UpdateOwnerDto,
    shares: OwnerParcelShare[],
    initialShares: OwnerParcelShare[],
  ) => {
    if (!selectedOwner) return;

    try {
      const res = await fromSafePromise(
        updateOwnerMutation.mutateAsync({
          id: selectedOwner.id,
          value,
        }),
      );

      if (res.isErr() || !res.value?.success) {
        console.error('خطا در ویرایش مالک:', res.isErr() ? res.error : res.value);
        toast.error(
          res.isErr()
            ? 'ویرایش مالک با خطا مواجه شد'
            : res.value?.message ?? 'ویرایش مالک با خطا مواجه شد',
        );
        return;
      }

      try {
        await saveOwnerParcelShares(selectedOwner.id, initialShares, shares);
      } catch (error) {
        console.error('خطا در ذخیره سهم قطعه‌های مالک:', error);
        await invalidateOwnerAndParcelQueries();
        setIsEditDialogOpen(false);
        setSelectedOwner(undefined);
        setEditStep(0);
        toast.error(
          `اطلاعات مالک ذخیره شد، اما بروزرسانی قطعه‌ها کامل نشد${
            error instanceof Error ? `: ${error.message}` : '.'
          }`,
        );
        return;
      }

      await invalidateOwnerAndParcelQueries();
      setIsEditDialogOpen(false);
      setSelectedOwner(undefined);
      setEditStep(0);
      toast.success('اطلاعات مالک و قطعه‌های او با موفقیت ویرایش شد');
    } catch (error) {
      console.error('خطا در ویرایش مالک:', error);
      toast.error(
        error instanceof Error ? error.message : 'ویرایش مالک با خطا مواجه شد',
      );
    }
  };

  const invalidateOwnerAndParcelQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ownersQuery.queryKey,
        refetchType: 'all',
      }),
      queryClient.invalidateQueries({
        queryKey: api.get('/parcels').queryOptions.queryKey,
      }),
    ]);
  };

  // ========================================
  // Data Filtering
  // ========================================

  // ========================================
  // Columns
  // ========================================

  const columns: ColumnDef<BasicTableFeatures, Owner>[] = [
    {
      accessorKey: 'name',
      header: 'نام مالک',
      cell: ({ getValue, row }) => (
        <div className="flex items-center gap-3">
          {onRowClick && <span className={`${selectedOwnerId === row.original.id ? 'bg-action-primary' : 'bg-background-hover'} flex items-center justify-center rounded-full w-5 h-5`}>
            <Check size={15} className={`${selectedOwnerId === row.original.id ? 'block' : 'hidden'}`} color='var(--app-text-dark)' />
          </span>}
          {onRowClick ? (
            <span className="font-medium text-primary">
              {getValue<string>()}
            </span>
          ) : (
            <Link
              href={`/dashboard/owners/${row.original.id}`}
              className="font-medium text-primary hover:underline"
            >
              {getValue<string>()}
            </Link>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'parcelsCount',
      header: 'تعداد قطعات',
      cell: ({ getValue }) => (
        <span>{faNum(getValue<number | undefined>() ?? 0)}</span>
      ),
    },
    {
      accessorKey: 'totalArea',
      header: 'مساحت کل',
      cell: ({ getValue }) => {
        const area = getValue<number | undefined>();

        return area != null ? `${faNum(area)} متر مربع` : '—';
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
  ];

  (permission.update || permission.delete) &&
  columns.push({
    id: 'actions',
      header: 'عملیات',
      enableSorting: false,
      cell: ({ row }) => {
        const owner = row.original;

        return (
          <div
            className="flex items-center justify-start gap-2.5"
            onClick={(event) => event.stopPropagation()}
          >
            {permission.update && (
            <button
              type="button"
              title="ویرایش پروژه"
              onClick={() => handleEditOwner(owner)}
              className="rounded-xl p-3 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer bg-surface-muted/60 hover:bg-surface-muted-hover/70"
            >
              <Pencil size={17} />
              <span>ویرایش</span>
            </button>
            )}
            {permission.delete && (
            <button
              type="button"
              title="حذف پروژه"
              onClick={() => handleDeleteOwner(owner)}
              className="rounded-xl p-3 text-action-error bg-action-error/10 dark:bg-action-error/70 dark:text-current dark:hover:bg-action-error-hover hover:bg-action-error/20 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer"
            >
              <Trash2 size={17} />
              <span>حذف</span>
            </button>
            )}
          </div>
        );
      },
  })

  // ========================================
  // Table
  // ========================================

  const table = useTable({
    features: BASIC_TABLE_FEATURES,
    columns,
    data: owners?.items ?? [],
  });

  // ========================================
  // Render
  // ========================================

  return (
    <div className="space-y-4">
      {showSearch && (
        <Search
          key={search}
          initialValue={search}
          onSearch={(value) =>
            void setQueryParams({ search: value, page: 1 })
          }
        />
      )}

      {isError ? (
        <div className="py-10 text-center text-red-400">
          خطا در دریافت اطلاعات مالکین
        </div>
      ) : (
        <Table
          table={table}
          isLoading={isPending}
          onRowClick={onRowClick}
          onPageChange={(nextPage) =>
            void setQueryParams({ page: nextPage })
          }
          pagination={{
            limit: owners?.limit ?? limit,
            page,
            total: owners?.total ?? 0,
            itemLabel: 'مالک',
          }}
        />
      )}

      {/* Edit Project Dialog */}
      {permission.update && (
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) {
            setSelectedOwner(undefined);
            setEditStep(0);
          }
        }}
        title={editStep === 0 ? 'اطلاعات مالک' : 'قطعه‌های مالک'}
        description={
          editStep === 0
            ? `ویرایش اطلاعات مالک ${selectedOwner?.name ?? ''}`
            : 'اختصاص قطعه اختیاری است؛ قطعه‌ها و درصد سهم مالک را مشخص کنید.'
        }
        className="sm:max-w-3xl"
      >
        <OwnersUpdateForm
          owner={selectedOwner}
          onUpdate={handleUpdateOwner}
          isOpen={isEditDialogOpen}
          isSubmitting={updateOwnerMutation.isPending}
          onStepChange={setEditStep}
        />
      </Dialog>
      )}
      {/* Delete Project Dialog */}
      {permission.delete && (
      <DialogPopup
        open={isDeleteDialogOpen}
        onOpenChange={handleCloseDeleteDialog}
        title="حذف مالک"
        description={`آیا از حذف مالک «${selectedOwner?.name ?? ''}» اطمینان دارید؟`}
        confirmText="حذف مالک"
        isLoading={deleteOwnerMutation.isPending}
        onConfirm={handleConfirmDelete}
      >
        <div className="space-y-3">
          <p className="text-sm text-text/70">
            با حذف مالک، سهم‌های او از قطعه‌های زیر آزاد می‌شود:
          </p>
          {areOwnerParcelsPending ? (
            <p role="status" className="text-sm text-text/65">
              در حال دریافت قطعه‌های مالک...
            </p>
          ) : areOwnerParcelsError ? (
            <p role="alert" className="text-sm text-action-error">
              دریافت قطعه‌های مالک ناموفق بود.
            </p>
          ) : ownerParcels?.length ? (
            <ul
              aria-label="قطعه‌ها و سهم‌های مالک"
              className="max-h-48 space-y-2 overflow-y-auto"
            >
              {ownerParcels.map(({ parcelId, parcel, sharePct }) => (
                <li
                  key={parcelId}
                  className="flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2 text-sm"
                >
                  <span className="min-w-0 truncate font-medium text-foreground">
                    {parcel.name ?? `قطعه ${parcelId}`}
                  </span>
                  <span className="shrink-0 text-text/70">
                    سهم مالک:{' '}
                    {sharePct.toLocaleString('fa-IR', {
                      maximumFractionDigits: 4,
                    })}
                    ٪
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text/65">
              این مالک در حال حاضر سهمی از هیچ قطعه‌ای ندارد.
            </p>
          )}
        </div>
      </DialogPopup>
      )}
    </div>
  );
}

async function saveOwnerParcelShares(
  ownerId: string,
  initialShares: OwnerParcelShare[],
  shares: OwnerParcelShare[],
) {
  const initialByParcelId = new Map(
    initialShares.map((share) => [share.parcelId, share]),
  );
  const updatedByParcelId = new Map(
    shares.map((share) => [share.parcelId, share]),
  );

  for (const parcelId of initialByParcelId.keys()) {
    if (!updatedByParcelId.has(parcelId)) {
      await api.client.delete('/parcels/{id}/owners/{ownerId}', {
        path: { id: parcelId, ownerId },
      });
    }
  }

  const changedShares = shares
    .map((share) => ({
      share,
      initial: initialByParcelId.get(share.parcelId),
    }))
    .filter(
      (
        entry,
      ): entry is {
        share: OwnerParcelShare;
        initial: OwnerParcelShare;
      } =>
        entry.initial !== undefined &&
        Math.round(entry.initial.sharePct * 10000) !==
          Math.round(entry.share.sharePct * 10000),
    )
    .sort(
      (left, right) =>
        Number(left.share.sharePct > left.initial.sharePct) -
        Number(right.share.sharePct > right.initial.sharePct),
    );

  for (const { share } of changedShares) {
    await api.client.patch('/parcels/{id}/owners/{ownerId}', {
      path: { id: share.parcelId, ownerId },
      body: { sharePct: share.sharePct },
    });
  }

  for (const share of shares) {
    if (!initialByParcelId.has(share.parcelId)) {
      await api.client.post('/parcels/{id}/owners', {
        path: { id: share.parcelId },
        body: { ownerId, sharePct: share.sharePct },
      });
    }
  }
}
