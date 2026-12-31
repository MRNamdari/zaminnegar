'use client';

import { api } from '@/app/_lib/api.client';
import { formatHistoryDate } from '@/app/util';
import { useQuery } from '@tanstack/react-query';
import { FileExclamationPoint } from 'lucide-react';
import { useRouter } from 'next/navigation';
import TrackingCode from '../../portal/complaints/TrackingCode';

const actionLabels = {
  OPEN: 'باز',
  IN_PROGRESS: '	در حال بررسی',
  WAITING_FOR_OWNER: 'در انتظار مالک',
  RESOLVED: 'رسیدگی‌شده',
  CLOSED: 'بسته‌شده',
};

export function Complaints() {
  const { data, isLoading, isError } = useQuery(
    api.get('/tickets').queryOptions,
  );

  const router = useRouter();

  return (
    <div className="w-full h-full flex flex-col min-h-0 col-span-2">
      {isLoading ? (
        <p dir="rtl" className="w-full h-full flex items-center justify-center">
          در حال بارگذاری...
        </p>
      ) : isError ? (
        <p dir="rtl" className="w-full h-full flex items-center justify-center">
          بارگذاری با خطا مواجه شد!
        </p>
      ) : (
        <>
          <h2 className="text-xl font-semibold mr-2 flex flex-row-reverse gap-2">
            <FileExclamationPoint /> شکایات
          </h2>

          <div className="flex flex-col items-end gap-2.5 mt-5 flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2">
            {data?.items.map((ticket) => (
              <div
                onClick={() => {
                  router.push('/');
                }}
                key={ticket.id}
                className="flex flex-row-reverse w-full items-center justify-between p-2 rounded-xl bg-surface cursor-pointer transition duration-300 hover:scale-101"
              >
                <div className="flex items-center gap-4 w-full flex-row-reverse">
                  <span
                    className={`w-5.5 h-5.5 rounded-full ${
                      ticket.status === 'OPEN'
                        ? 'bg-blue-500'
                        : ticket.status === 'IN_PROGRESS'
                          ? 'bg-orange-500'
                          : ticket.status === 'WAITING_FOR_OWNER'
                            ? 'bg-purple-500'
                            : ticket.status === 'RESOLVED'
                              ? 'bg-green-500'
                              : 'bg-gray-500'
                    }`}
                  />

                  <div className="flex min-w-0 flex-col items-start gap-1">
                    <div className="max-w-full truncate rounded-xl bg-black-fixed px-2 py-1 text-xs font-normal text-white">
                      {ticket.title}
                    </div>
                    <TrackingCode value={ticket.trackingCode} />
                  </div>

                  <p
                    dir="rtl"
                    className="text-xs font-normal text-text text-ellipsis"
                  >
                    {actionLabels[ticket.status]}
                  </p>
                </div>

                <span
                  dir="rtl"
                  className="text-xs font-normal text-text text-nowrap"
                >
                  {formatHistoryDate(String(ticket.createdAt))}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
