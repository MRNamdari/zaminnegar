'use client';

import { useTable, type ColumnDef } from '@tanstack/react-table';
import {
  BASIC_TABLE_FEATURES,
  Table,
  type BasicTableFeatures,
} from '../../dashboard/table/Table';
import Link from 'next/link';
import type { TicketResponseDto, TicketStatus } from '@zaminnegar/api-client';

const statusConfig: Record<
  TicketStatus,
  { label: string; className: string }
> = {
  OPEN: {
    label: 'در انتظار بررسی',
    className: 'bg-map-orange/20 text-map-orange',
  },
  IN_PROGRESS: {
    label: 'در حال بررسی',
    className: 'bg-blue-500/10 text-blue-600',
  },
  WAITING_FOR_OWNER: {
    label: 'در انتظار پاسخ شما',
    className: 'bg-map-orange/20 text-map-orange',
  },
  RESOLVED: {
    label: 'رسیدگی‌شده',
    className: 'bg-map-green/20 text-map-green',
  },
  CLOSED: {
    label: 'بسته‌شده',
    className: 'bg-surface-muted text-text/70',
  },
};

const map = new Map([
  ['TECHNICAL_SUPPORT', 'پشتیبانی فنی'],
  ['PARCEL_ISSUE', 'مشکل مربوط به قطعه'],
  ['DOCUMENT_ISSUE', 'مشکل مربوط به مدارک'],
  ['OTHER', 'سایر'],
]);

export default function ComplaintsTable({data} : {data: TicketResponseDto[]}) {

  const columns: ColumnDef<BasicTableFeatures, TicketResponseDto>[] = [
    {
      accessorKey: 'title',
      header: 'عنوان شکایت',
      cell: ({row}) => (
        <Link
          href={`/portal/complaints/${row.original.id}`}
          className="font-medium text-primary hover:underline"
        >
          <code>{row.original.title ?? 'عنوان شکایت'}</code>
        </Link>
      )
    },
    {
      accessorKey: 'subject',
      header: 'موضوع شکایت',
      cell: ({getValue}) => (
        <span>
          {map.get(getValue<TicketResponseDto['subject']>()) ??
            getValue<TicketResponseDto['subject']>()}
        </span>
      )
    },
    {
      accessorKey: 'parcelName',
      header: 'قطعه',
      cell: ({ row }) => (
        <span className="block max-w-md truncate">
          {row.original.parcelName}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'وضعیت',
      cell: ({ getValue }) => {
        const status = statusConfig[getValue<TicketStatus>()];

        return (
          <span
            className={`inline-flex whitespace-nowrap rounded-full p-3 text-sm font-medium ${status.className}`}
          >
            {status.label}
          </span>
        );
      },
    },
  ];

  const table = useTable({
    features: BASIC_TABLE_FEATURES,
    columns,
    data: data,
    getRowId: (complaint) => String(complaint.id),
  });

  return <Table table={table} />;
}
