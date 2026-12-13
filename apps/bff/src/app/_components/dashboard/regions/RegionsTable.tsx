'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTable, type ColumnDef } from '@tanstack/react-table';
import type {
  RegionResponseDto as Region,
  UpdateRegionDto,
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
  useDeleteRegionMutation,
  useUpdateRegionMutation,
} from '@/app/features/regions/mutation';
import RegionsUpdateForm from './RegionsUpdateForm';
import { faNum } from '@/app/util';
import Link from 'next/link';

type RegionsTableProps = DashboardTableProps<{
  update: boolean;
  delete: boolean;
}>;

export default function RegionsTable({
  page: initialPage,
  limit: initialLimit,
  search: initialSearch,
  permission,
}: RegionsTableProps) {
  const queryClient = useQueryClient();
  const [{ page, limit, search }, setQueryParams] =
    useDashboardTableQueryState({
      page: initialPage,
      limit: initialLimit,
      search: initialSearch,
    });
  const [selectedRegion, setSelectedRegion] = useState<Region>();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const regionsQuery = api.get('/regions', {
    query: { search, page, limit },
  }).queryOptions;
  const { data: regions, isPending, isError } = useQuery(regionsQuery);

  const deleteRegionMutation = useDeleteRegionMutation();
  const updateRegionMutation = useUpdateRegionMutation();

  const handleEditRegion = (region: Region) => {
    setSelectedRegion(region);
    setIsEditDialogOpen(true);
  };

  const handleDeleteRegion = (region: Region) => {
    setSelectedRegion(region);
    setIsDeleteDialogOpen(true);
  };

  const handleCloseDeleteDialog = (open: boolean) => {
    setIsDeleteDialogOpen(open);
    if (!open) {
      setSelectedRegion(undefined);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedRegion) return;

    const result = await deleteRegionMutation.mutateAsync(selectedRegion.id);
    if (!result.success) {
      toast.error(result.message);
      throw new Error(result.message);
    }

    await queryClient.invalidateQueries({
      queryKey: regionsQuery.queryKey,
    });
    toast.success('منطقه با موفقیت حذف شد');
  };

  const handleUpdateRegion = async (value: UpdateRegionDto) => {
    if (!selectedRegion) return;

    const result = await updateRegionMutation.mutateAsync({
      id: selectedRegion.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    await queryClient.invalidateQueries({
      queryKey: regionsQuery.queryKey,
    });
    setIsEditDialogOpen(false);
    setSelectedRegion(undefined);
    toast.success('منطقه با موفقیت ویرایش شد');
  };

  const columns: ColumnDef<BasicTableFeatures, Region>[] = [
    {
      accessorKey: 'name',
      header: 'نام منطقه',
      cell: ({ row }) => (
        <Link
          href={`/dashboard/regions/${row.original.id}`}
          className="font-medium text-primary hover:underline"
        >
          <code>{row.original.name}</code>
        </Link>
      ),
    },
    {
      accessorKey: 'blocksCount',
      header: 'تعداد بلوک‌ها',
      cell: ({ getValue }) => (
        <span>{faNum(getValue<number | undefined>() ?? 0)}</span>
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
      accessorKey: 'areaM2',
      header: 'مساحت',
      cell: ({ getValue }) => <span>{faNum(getValue<number>())} متر مربع</span>,
    },
    {
      accessorKey: 'status',
      header: 'وضعیت منطقه',
      cell: ({ getValue }) => {
        const status = getValue<Region['status']>();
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
        const region = row.original;

        return (
          <div className="flex items-center justify-start gap-2.5">
            {permission.update && (
            <button
              type="button"
              title="ویرایش منطقه"
              onClick={() => handleEditRegion(region)}
              className="rounded-xl p-3 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer bg-surface-muted/60 hover:bg-surface-muted-hover/70"
            >
              <Pencil size={17} />
              <span>ویرایش</span>
            </button>
            )}
            {permission.delete && (
            <button
              type="button"
              title="حذف منطقه"
              onClick={() => handleDeleteRegion(region)}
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
    data: regions?.items ?? [],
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
          خطا در دریافت اطلاعات مناطق
        </div>
      ) : (
        <Table
          table={table}
          isLoading={isPending}
          onPageChange={(nextPage) =>
            void setQueryParams({ page: nextPage })
          }
          pagination={{
            limit: regions?.limit ?? limit,
            page,
            total: regions?.total ?? 0,
            itemLabel: 'منطقه',
          }}
        />
      )}
      {permission.update && (
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setSelectedRegion(undefined);
        }}
        title="ویرایش منطقه"
        description={`ویرایش اطلاعات منطقه ${selectedRegion?.name ?? ''}`}
      >
        <RegionsUpdateForm
          region={selectedRegion}
          onUpdate={handleUpdateRegion}
          isOpen={isEditDialogOpen}
        />
      </Dialog>
      )}
      {permission.delete && (
      <DialogPopup
        open={isDeleteDialogOpen}
        onOpenChange={handleCloseDeleteDialog}
        title="حذف منطقه"
        description={`آیا از حذف منطقه «${selectedRegion?.name ?? ''}» اطمینان دارید؟`}
        confirmText="حذف منطقه"
        isLoading={deleteRegionMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
      )}
    </div>
  );
}
