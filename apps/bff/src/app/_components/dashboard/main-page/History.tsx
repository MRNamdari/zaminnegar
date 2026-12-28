'use client'

import { api } from '@/app/_lib/api.client';
import { formatHistoryDate } from '@/app/util';
import { useQuery } from '@tanstack/react-query';
import { Clock } from 'lucide-react';

const actionLabels = {
  create: 'ایجاد',
  update: 'ویرایش',
  delete: 'حذف',
};

const tableLabels: Record<string, string> = {
  users: 'کاربر',
  roles: 'نقش',
  user_role_assignments: 'تخصیص نقش کاربر',
  projects: 'پروژه',
  regions: 'منطقه',
  blocks: 'بلوک',
  boundaries: 'محدوده',
  parcels: 'قطعه',
  parcel_ownerships: 'مالکیت قطعه',
  owners: 'مالک',
  permissions: 'دسترسی',
  role_permissions: 'دسترسی نقش',
  documents: 'سند',
  tickets: 'شکایت',
  ticket_messages: 'پیام شکایت',
  ticket_message_documents: 'پیوست پیام شکایت',
};


export function History() {

  const { data , isLoading , isError } = useQuery(api.get('/audit-logs').queryOptions);

  console.log(data)


return (
  <div className="w-full h-full flex flex-col min-h-0">
    {isLoading ? (
      <p dir='rtl' className='w-full h-full flex items-center justify-center' >در حال بارگذاری...</p>
    ) : isError ? (
      <p dir='rtl' className='w-full h-full flex items-center justify-center' >بارگذاری با خطا مواجه شد!</p>
    ) : (
      <>
        <h2 className="text-xl font-semibold mr-2 flex flex-row-reverse gap-2">
          <Clock /> آخرین فعالیت ها
        </h2>

        <div className="flex flex-col items-end gap-2.5 mt-5 flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2">
          {data?.items.map((task) => (
            <div
              key={task.id}
              className="flex flex-row-reverse w-full items-center justify-between p-2 rounded-xl bg-surface transition duration-300 hover:scale-101"
            >
              <div className="flex items-center gap-4 w-full flex-row-reverse">
                <span
                  className={`w-5.5 h-5.5 rounded-full ${
                    task.action === "create"
                      ? "bg-green-500"
                      : task.action === "update"
                        ? "bg-yellow-500"
                        : "bg-red-500"
                  }`}
                />

                <div className="px-2 min-h-5.5 flex items-center text-xs font-normal rounded-xl bg-black-fixed text-white">
                  {task.actorUsername}
                </div>

                <p dir="rtl" className="text-xs font-normal text-text">
                  {actionLabels[task.action]}{' '}
                  {tableLabels[task.tableName] ?? task.tableName}
                </p>
              </div>

              <span
                dir="rtl"
                className="text-xs font-normal text-text text-nowrap"
              >
                {formatHistoryDate(String(task.createdAt))}
              </span>
            </div>
          ))}
        </div>
      </>
    )}
  </div>
);
}
