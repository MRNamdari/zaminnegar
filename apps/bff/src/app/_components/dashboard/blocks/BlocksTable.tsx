'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTable, type ColumnDef } from '@tanstack/react-table';
import type {
  BlockResponseDto as Block,
  UpdateBlockDto,
} from '@zaminnegar/api-client';
import { Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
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
  useDeleteBlockMutation,
  useUpdateBlockMutation,
} from '@/app/features/blocks/mutation';
import BlocksUpdateForm from './BlocksUpdateForm';
import { faNum } from '@/app/util';

type BlocksTableProps = DashboardTableProps<{
  update: boolean;
  delete: boolean;
}>;

export default function BlocksTable({
  page: initialPage,
  limit: initialLimit,
  search: initialSearch,
  permission,
}: BlocksTableProps) {
  const queryClient = useQueryClient();
  const [{ page, limit, search }, setQueryParams] =
    useDashboardTableQueryState({
      page: initialPage,
      limit: initialLimit,
      search: initialSearch,
    });
  const [selectedBlock, setSelectedBlock] = useState<Block>();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const blocksQuery = api.get('/blocks', {
    query: { search, page, limit },
  }).queryOptions;
  const { data: blocks, isPending, isError } = useQuery(blocksQuery);

  const deleteBlockMutation = useDeleteBlockMutation();
  const updateBlockMutation = useUpdateBlockMutation();

  const handleEditBlock = (block: Block) => {
    setSelectedBlock(block);
    setIsEditDialogOpen(true);
  };

  const handleDeleteBlock = (block: Block) => {
    setSelectedBlock(block);
    setIsDeleteDialogOpen(true);
  };

  const handleCloseDeleteDialog = (open: boolean) => {
    setIsDeleteDialogOpen(open);
    if (!open) {
      setSelectedBlock(undefined);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedBlock) return;

    const result = await deleteBlockMutation.mutateAsync(selectedBlock.id);
    if (!result.success) {
      toast.error(result.message);
      throw new Error(result.message);
    }

    await queryClient.invalidateQueries({
      queryKey: blocksQuery.queryKey,
    });
    toast.success('بلوک با موفقیت حذف شد');
  };

  const handleUpdateBlock = async (value: UpdateBlockDto) => {
    if (!selectedBlock) return;

    const result = await updateBlockMutation.mutateAsync({
      id: selectedBlock.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    await queryClient.invalidateQueries({
      queryKey: blocksQuery.queryKey,
    });
    setIsEditDialogOpen(false);
    setSelectedBlock(undefined);
    toast.success('بلوک با موفقیت ویرایش شد');
  };

  const columns: ColumnDef<BasicTableFeatures, Block>[] = [
    {
      accessorKey: 'name',
      header: 'نام بلوک',
      cell: ({ row }) => (
        <Link
          href={`/dashboard/blocks/${row.original.id}`}
          className="font-medium text-primary hover:underline"
        >
          <code>{row.original.name}</code>
        </Link>
      ),
    },
    {
      accessorFn: (block) => block.region?.name ?? '',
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
      header: 'وضعیت بلوک',
      cell: ({ getValue }) => {
        const status = getValue<Block['status']>();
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
        const block = row.original;

        return (
          <div className="flex items-center justify-start gap-2.5">
            {permission.update && (
              <button
                type="button"
                title="ویرایش بلوک"
                onClick={() => handleEditBlock(block)}
                className="rounded-xl p-3 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer bg-surface-muted/60 hover:bg-surface-muted-hover/70"
              >
                <Pencil size={17} />
                <span>ویرایش</span>
              </button>
            )}

            {permission.delete && (
              <button
                type="button"
                title="حذف بلوک"
                onClick={() => handleDeleteBlock(block)}
                className="rounded-xl p-3 text-action-error bg-action-error/10 dark:bg-action-error/70 dark:text-current dark:hover:bg-action-error-hover hover:bg-action-error/20 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer"
              >
                <Trash2 size={17} />
                <span>حذف</span>
              </button>
            )}
          </div>
        );
      },
    });
  const table = useTable({
    features: BASIC_TABLE_FEATURES,
    columns,
    data: blocks?.items ?? [],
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
          خطا در دریافت اطلاعات بلوک‌ها
        </div>
      ) : (
        <Table
          table={table}
          isLoading={isPending}
          onPageChange={(nextPage) =>
            void setQueryParams({ page: nextPage })
          }
          pagination={{
            limit: blocks?.limit ?? limit,
            page,
            total: blocks?.total ?? 0,
            itemLabel: 'بلوک',
          }}
        />
      )}
      {permission.update && (
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setSelectedBlock(undefined);
        }}
        title="ویرایش بلوک"
        description={`ویرایش اطلاعات بلوک ${selectedBlock?.name ?? ''}`}
      >
        <BlocksUpdateForm
          block={selectedBlock}
          onUpdate={handleUpdateBlock}
          isOpen={isEditDialogOpen}
        />
      </Dialog>
      )}
      {permission.delete && (
      <DialogPopup
        open={isDeleteDialogOpen}
        onOpenChange={handleCloseDeleteDialog}
        title="حذف بلوک"
        description={`آیا از حذف بلوک «${selectedBlock?.name ?? ''}» اطمینان دارید؟`}
        confirmText="حذف بلوک"
        isLoading={deleteBlockMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
      )}
    </div>
  );
}
