'use client';

import { useTable, type ColumnDef } from '@tanstack/react-table';
import {
  BASIC_TABLE_FEATURES,
  Table,
  type BasicTableFeatures,
} from '../../dashboard/table/Table';
import Link from 'next/link';

type ComplaintStatus = 'pending' | 'in-progress' | 'resolved';

type Complaint = {
  id: number;
  title: string;
  subject: string;
  description: string;
  status: ComplaintStatus;
};

const mockData: Complaint[] = [
  {
    id: 1,
    title: 'درخواست بررسی مرز قطعه',
    subject: 'مشکلات مربوط به قطعه',
    description: 'مرز ثبت‌شده با محدوده واقعی قطعه مطابقت ندارد.',
    status: 'in-progress',
  },
  {
    id: 2,
    title: 'پیگیری وضعیت مالکیت',
    subject: 'اطلاعات مالکیت',
    description: 'وضعیت مالکیت پس از بارگذاری مدارک هنوز به‌روزرسانی نشده است.',
    status: 'pending',
  },
  {
    id: 3,
    title: 'اصلاح مشخصات زمین',
    subject: 'اطلاعات قطعه',
    description: 'مساحت درج‌شده برای قطعه نیاز به بررسی و اصلاح دارد.',
    status: 'resolved',
  },
];

const statusConfig: Record<
  ComplaintStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'در انتظار بررسی',
    className: 'bg-map-orange/20 text-map-orange',
  },
  'in-progress': {
    label: 'در حال بررسی',
    className: 'bg-blue-500/10 text-blue-600',
  },
  resolved: {
    label: 'رسیدگی‌شده',
    className: 'bg-map-green/20 text-map-green',
  },
};

export default function ComplaintsTable() {
  const columns: ColumnDef<BasicTableFeatures, Complaint>[] = [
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
    },
    {
      accessorKey: 'description',
      header: 'توضیحات',
      cell: ({ getValue }) => (
        <span className="block max-w-md truncate" title={getValue<string>()}>
          {getValue<string>()}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'وضعیت',
      cell: ({ getValue }) => {
        const status = statusConfig[getValue<ComplaintStatus>()];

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
    data: mockData,
    getRowId: (complaint) => String(complaint.id),
  });

  return <Table table={table} />;
}
