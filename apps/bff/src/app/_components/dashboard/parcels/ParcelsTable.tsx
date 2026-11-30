'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTable, type ColumnDef } from '@tanstack/react-table';
import type {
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
import {
  useDeleteParcelMutation,
  useUpdateParcelMutation,
} from '@/app/features/parcels/mutation';
import ParcelsUpdateForm from './ParcelsUpdateForm';

export default function ParcelsTable() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedParcel, setSelectedParcel] = useState<Parcel>();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const parcelsQuery = api.get('/parcels').queryOptions;
  const {
    data: parcels,
    isPending,
    isError,
  } = useQuery(parcelsQuery);

  const deleteParcelMutation = useDeleteParcelMutation();
  const updateParcelMutation = useUpdateParcelMutation();

  const handleEditParcel = (parcel: Parcel) => {
    setSelectedParcel(parcel);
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

    await queryClient.invalidateQueries({
      queryKey: parcelsQuery.queryKey,
    });
    toast.success('قطعه با موفقیت حذف شد');
  };

  const handleUpdateParcel = async (value: UpdateParcelDto) => {
    if (!selectedParcel) return;

    const result = await updateParcelMutation.mutateAsync({
      id: selectedParcel.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    await queryClient.invalidateQueries({
      queryKey: parcelsQuery.queryKey,
    });
    setIsEditDialogOpen(false);
    setSelectedParcel(undefined);
    toast.success('قطعه با موفقیت ویرایش شد');
  };

  const query = search.trim().toLocaleLowerCase();
  const filteredParcels = (parcels?.items ?? []).filter((parcel) =>
    `${parcel.name} ${parcel.region?.name ?? ''} ${parcel.block?.name ?? ''}`
      .toLocaleLowerCase()
      .includes(query),
  );

  const columns: ColumnDef<BasicTableFeatures, Parcel>[] = [
    {
      accessorKey: 'name',
      header: 'نام قطعه',
      cell: ({ getValue }) => (
        <span className="font-medium text-primary">{getValue<string>()}</span>
      ),
    },
    {
      accessorFn: (parcel) => parcel.region?.name ?? '',
      id: 'region',
      header: 'منطقه',
    },
    {
      accessorFn: (parcel) => parcel.block?.name ?? '',
      id: 'block',
      header: 'بلوک',
      cell: ({ getValue }) => <span>{getValue<string>() || '—'}</span>,
    },
    {
      accessorKey: 'ownershipsCount',
      header: 'تعداد مالکین',
      cell: ({ getValue }) => (
        <span>{getValue<number | undefined>() ?? 0}</span>
      ),
    },
    {
      accessorKey: 'areaM2',
      header: 'مساحت',
      cell: ({ getValue }) => (
        <span>{getValue<number>().toLocaleString('fa-IR')} متر مربع</span>
      ),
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
    {
      id: 'actions',
      header: 'عملیات',
      enableSorting: false,
      cell: ({ row }) => {
        const parcel = row.original;

        return (
          <div className="flex items-center justify-start gap-2.5">
            <button
              type="button"
              title="ویرایش قطعه"
              onClick={() => handleEditParcel(parcel)}
              className="rounded-xl p-3 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer bg-surface-muted/60 hover:bg-surface-muted-hover/70"
            >
              <Pencil size={17} />
              <span>ویرایش</span>
            </button>

            <button
              type="button"
              title="حذف قطعه"
              onClick={() => handleDeleteParcel(parcel)}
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

  const table = useTable({
    features: BASIC_TABLE_FEATURES,
    columns,
    data: filteredParcels,
  });

  return (
    <div className="space-y-4">
      <Search onSearch={setSearch} />

      {isError ? (
        <div className="py-10 text-center text-red-400">
          خطا در دریافت اطلاعات قطعه‌ها
        </div>
      ) : (
        <Table table={table} isLoading={isPending} />
      )}

      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setSelectedParcel(undefined);
        }}
        title="ویرایش قطعه"
        description={`ویرایش اطلاعات قطعه ${selectedParcel?.name ?? ''}`}
      >
        <ParcelsUpdateForm
          parcel={selectedParcel}
          onUpdate={handleUpdateParcel}
          isOpen={isEditDialogOpen}
        />
      </Dialog>

      <DialogPopup
        open={isDeleteDialogOpen}
        onOpenChange={handleCloseDeleteDialog}
        title="حذف قطعه"
        description={`آیا از حذف قطعه «${selectedParcel?.name ?? ''}» اطمینان دارید؟`}
        confirmText="حذف قطعه"
        isLoading={deleteParcelMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
