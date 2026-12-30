'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTable, type ColumnDef } from '@tanstack/react-table';
import {
  ParcelResponseDto as Parcel,
  UpdateParcelDto,
} from '@zaminnegar/api-client';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { api } from '@/app/_lib/api.client';
import Search from '@/app/_components/dashboard/Search';
import DialogPopup from '../../DeletePopup';
import { Dialog } from '../../Dialog';
import {
  Table,
  BASIC_TABLE_FEATURES,
  type BasicTableFeatures,
} from '../table/Table';
import type { DashboardTableProps } from '../table/dashboard-table-props';
import { useDashboardTableQueryState } from '../table/use-dashboard-table-query-state';
import {
  useDeleteParcelMutation,
  useUpdateParcelMutation,
} from '@/app/features/parcels/mutation';
import ParcelsUpdateForm from './ParcelsUpdateForm';
import type { ParcelOwnershipShare } from './ParcelOwnershipEditor';
import { faNum } from '@/app/util';
import Link from 'next/link';

type ParcelsTableProps = DashboardTableProps<{
  update: boolean;
  delete: boolean;
}>;

export default function ParcelsTable({
  page: initialPage,
  limit: initialLimit,
  search: initialSearch,
  permission,
}: ParcelsTableProps) {
  const queryClient = useQueryClient();
  const [{ page, limit, search }, setQueryParams] = useDashboardTableQueryState(
    {
      page: initialPage,
      limit: initialLimit,
      search: initialSearch,
    },
  );
  const [selectedParcel, setSelectedParcel] = useState<Parcel>();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editStep, setEditStep] = useState<0 | 1>(0);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const parcelsQuery = api.get('/parcels', {
    query: { search, page, limit },
  }).queryOptions;
  const { data: parcels, isPending, isError } = useQuery(parcelsQuery);

  const deleteParcelMutation = useDeleteParcelMutation();
  const updateParcelMutation = useUpdateParcelMutation();

  const handleEditParcel = (parcel: Parcel) => {
    setSelectedParcel(parcel);
    setEditStep(0);
    setIsEditDialogOpen(true);
  };

  const handleDeleteParcel = (parcel: Parcel) => {
    setSelectedParcel(parcel);
    setIsDeleteDialogOpen(true);
  };

  const handleCloseDeleteDialog = (open: boolean) => {
    setIsDeleteDialogOpen(open);
    if (!open) {
      setSelectedParcel(undefined);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedParcel) return;

    const result = await deleteParcelMutation.mutateAsync(selectedParcel.id);
    if (!result.success) {
      toast.error(result.message);
      throw new Error(result.message);
    }

    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: parcelsQuery.queryKey,
        refetchType: 'all',
      }),
      queryClient.invalidateQueries({
        queryKey: ['map-editor', 'features'],
        refetchType: 'all',
      }),
      queryClient.invalidateQueries({
        queryKey: api.get('/owners').queryOptions.queryKey,
        refetchType: 'all',
      }),
    ]);
    toast.success('قطعه با موفقیت حذف شد');
  };

  const handleUpdateParcel = async (
    value: UpdateParcelDto,
    ownerships: ParcelOwnershipShare[],
    initialOwnerships: ParcelOwnershipShare[],
  ) => {
    if (!selectedParcel) return;

    try {
      const result = await updateParcelMutation.mutateAsync({
        id: selectedParcel.id,
        value,
      });
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      try {
        await saveParcelOwnerships(
          selectedParcel.id,
          initialOwnerships,
          ownerships,
        );
      } catch (error) {
        console.error('خطا در ذخیره مالکین قطعه:', error);
        await invalidateParcelQueries(selectedParcel.id);
        setIsEditDialogOpen(false);
        setSelectedParcel(undefined);
        toast.error(
          `اطلاعات قطعه ذخیره شد، اما بروزرسانی مالکین کامل نشد${
            error instanceof Error ? `: ${error.message}` : '.'
          }`,
        );
        return;
      }

      await invalidateParcelQueries(selectedParcel.id);
      setIsEditDialogOpen(false);
      setSelectedParcel(undefined);
      toast.success('اطلاعات قطعه و مالکین با موفقیت ویرایش شد');
    } catch (error) {
      console.error('خطا در ویرایش قطعه:', error);
      toast.error(
        error instanceof Error ? error.message : 'ویرایش قطعه ناموفق بود.',
      );
    }
  };

  const invalidateParcelQueries = async (parcelId: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: parcelsQuery.queryKey }),
      queryClient.invalidateQueries({
        queryKey: api.get('/owners').queryOptions.queryKey,
        refetchType: 'all',
      }),
      queryClient.invalidateQueries({
        queryKey: api.get('/parcels/{id}/owners', {
          path: { id: parcelId },
        }).queryOptions.queryKey,
      }),
    ]);
  };

  const columns: ColumnDef<BasicTableFeatures, Parcel>[] = [
    {
      accessorKey: 'name',
      header: 'نام قطعه',
      cell: ({ row }) => (
        <Link
          href={`/dashboard/parcels/${row.original.id}`}
          className="font-medium text-primary hover:underline"
        >
          <code>{row.original.name ?? 'مشاهده قطعه'}</code>
        </Link>
      ),
    },
    {
      accessorFn: (parcel) => parcel.region?.name ?? '',
      id: 'region',
      header: 'منطقه',
      cell: ({ row }) => (
        <Link
          href={`/dashboard/regions/${row.original.regionId}`}
          className="font-medium text-primary hover:underline"
        >
          <code>{row.original.region?.name ?? 'مشاهده منطقه'}</code>
        </Link>
      ),
    },
    {
      accessorFn: (parcel) => parcel.block?.name ?? '',
      id: 'block',
      header: 'بلوک',
      cell: ({ row }) => (
        <Link
          href={`/dashboard/blocks/${row.original.blockId}`}
          className="font-medium text-primary hover:underline"
        >
          <code>{row.original.block?.name ?? 'مشاهده بلوک'}</code>
        </Link>
      ),
    },
    {
      accessorKey: 'ownershipsCount',
      header: 'تعداد مالکین',
      cell: ({ getValue }) => (
        <span>{faNum(getValue<number | undefined>() ?? 0)}</span>
      ),
    },
    {
      accessorKey: 'areaM2',
      header: 'مساحت',
      cell: ({ getValue }) => <span>{faNum(getValue<number>())} متر مربع</span>,
    },
    {
      accessorKey: 'status',
      header: 'وضعیت قطعه',
      cell: ({ getValue }) => {
        const status = getValue<Parcel['status']>();
        const statusConfig = {
          active: {
            label: 'فعال',
            className: 'bg-green-500/10 text-green-600',
          },
          inactive: {
            label: 'غیرفعال',
            className: 'bg-red-500/10 text-red-600',
          },
        } as const;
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
        const parcel = row.original;

        return (
          <div className="flex items-center justify-start gap-2.5">
            {permission.update && (
            <button
              type="button"
              title="ویرایش قطعه"
              onClick={() => handleEditParcel(parcel)}
              className="rounded-xl p-3 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer bg-surface-muted/60 hover:bg-surface-muted-hover/70"
            >
              <Pencil size={17} />
              <span>ویرایش</span>
            </button>
            )}
            {permission.delete && (
            <button
              type="button"
              title="حذف قطعه"
              onClick={() => handleDeleteParcel(parcel)}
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

  const table = useTable({
    features: BASIC_TABLE_FEATURES,
    columns,
    data: parcels?.items ?? [],
  });

  return (
    <div className="space-y-4">
      <Search
        key={search}
        initialValue={search}
        onSearch={(value) => void setQueryParams({ search: value, page: 1 })}
      />

      {isError ? (
        <div className="py-10 text-center text-red-400">
          خطا در دریافت اطلاعات قطعه‌ها
        </div>
      ) : (
        <Table
          table={table}
          isLoading={isPending}
          onPageChange={(nextPage) => void setQueryParams({ page: nextPage })}
          pagination={{
            limit: parcels?.limit ?? limit,
            page,
            total: parcels?.total ?? 0,
            itemLabel: 'قطعه',
          }}
        />
      )}

      {permission.update && (
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) {
            setSelectedParcel(undefined);
            setEditStep(0);
          }
        }}
        title={editStep === 0 ? 'مشخصات قطعه' : 'مالکان قطعه'}
        description={
          editStep === 0
            ? 'اطلاعات اولیه قطعه جدید را وارد کنید.'
            : 'اختصاص مالک اختیاری است؛ مالکان و درصد سهم هرکدام را مشخص کنید.'
        }
        className="sm:max-w-3xl"
      >
        <ParcelsUpdateForm
          parcel={selectedParcel}
          onUpdate={handleUpdateParcel}
          onStepChange={setEditStep}
          isOpen={isEditDialogOpen}
          isSubmitting={updateParcelMutation.isPending}
        />
      </Dialog>
      )}
      {permission.delete && (
      <DialogPopup
        open={isDeleteDialogOpen}
        onOpenChange={handleCloseDeleteDialog}
        title="حذف قطعه"
        description={`آیا از حذف قطعه «${selectedParcel?.name ?? ''}» اطمینان دارید؟`}
        confirmText="حذف قطعه"
        isLoading={deleteParcelMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
      )}
    </div>
  );
}

async function saveParcelOwnerships(
  parcelId: string,
  initialOwnerships: ParcelOwnershipShare[],
  ownerships: ParcelOwnershipShare[],
) {
  const initialByOwnerId = new Map(
    initialOwnerships.map((ownership) => [ownership.ownerId, ownership]),
  );
  const updatedByOwnerId = new Map(
    ownerships.map((ownership) => [ownership.ownerId, ownership]),
  );

  for (const ownerId of initialByOwnerId.keys()) {
    if (!updatedByOwnerId.has(ownerId)) {
      await api.client.delete('/parcels/{id}/owners/{ownerId}', {
        path: { id: parcelId, ownerId },
      });
    }
  }

  const changes = ownerships
    .map((ownership) => ({
      ownership,
      initial: initialByOwnerId.get(ownership.ownerId),
    }))
    .filter(
      (
        entry,
      ): entry is {
        ownership: ParcelOwnershipShare;
        initial: ParcelOwnershipShare;
      } =>
        entry.initial !== undefined &&
        Math.round(entry.initial.sharePct * 10000) !==
          Math.round(entry.ownership.sharePct * 10000),
    )
    .sort(
      (left, right) =>
        Number(left.ownership.sharePct > left.initial.sharePct) -
        Number(right.ownership.sharePct > right.initial.sharePct),
    );

  for (const { ownership } of changes) {
    await api.client.patch('/parcels/{id}/owners/{ownerId}', {
      path: { id: parcelId, ownerId: ownership.ownerId },
      body: { sharePct: ownership.sharePct },
    });
  }

  for (const ownership of ownerships) {
    if (!initialByOwnerId.has(ownership.ownerId)) {
      await api.client.post('/parcels/{id}/owners', {
        path: { id: parcelId },
        body: ownership,
      });
    }
  }
}
