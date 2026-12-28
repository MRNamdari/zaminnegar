'use client';

import { api } from '@/app/_lib/api.client';
import { toPersianNumber } from '@/app/util';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutGrid,
  LayoutPanelTop,
  UserRound,
  VectorPolygon,
} from 'lucide-react';

export function ProjectInformation() {
  const {
    data: region,
    isLoading: regionLoading,
    isError: regionError,
  } = useQuery(api.get('/regions').queryOptions);
  const totalArea =
    region?.items.reduce((total, parcel) => {
      return total + parcel.areaM2;
    }, 0) ?? 0;

  const {
    data: parcels,
    isLoading: parcelsLoading,
    isError: parcelsError,
  } = useQuery(api.get('/parcels').queryOptions);

  const {
    data: owner,
    isLoading: ownerLoading,
    isError: ownerError,
  } = useQuery(api.get('/owners').queryOptions);

  return (
    <div className="w-full h-full flex flex-col min-h-0">
      {regionLoading || parcelsLoading || ownerLoading ? (
        <p dir="rtl" className="w-full h-full flex items-center justify-center">
          در حال بارگذاری...
        </p>
      ) : regionError || parcelsError || ownerError ? (
        <p dir="rtl" className="w-full h-full flex items-center justify-center">
          بارگذاری با خطا مواجه شد!
        </p>
      ) : (
        <>
          <h2 className="text-xl font-semibold mr-2 flex flex-row-reverse gap-2">
            <LayoutGrid /> اطلاعات پروژه
          </h2>
          <div className="flex flex-col justify-between h-full mt-5 gap-2  px-2">
            <div className="flex items-center justify-between flex-row-reverse p-3 h-full rounded-2xl bg-surface">
              <div className="flex flex-col items-end gap-2">
                <h4 className="text-sm font-normal text-zinc-500">
                  مساحت کل اراضی
                </h4>
                <div className="text-2xl font-bold flex gap-3">
                  هکتار <span>{toPersianNumber(totalArea/10000)}</span>
                </div>
              </div>
              <div className="p-2 bg-black-fixed text-white rounded-full w-17 h-17 flex items-center justify-center">
                <VectorPolygon size={30} className="stroke-action-primary" />
              </div>
            </div>
            <div className="flex items-center justify-between flex-row-reverse p-3 h-full rounded-2xl bg-surface">
              <div className="flex flex-col items-end gap-2">
                <h4 className="text-sm font-normal text-zinc-500">
                  تعداد قطعات
                </h4>
                <div className="text-2xl font-bold flex gap-3">
                  قطعه <span>{toPersianNumber(parcels?.items.length)}</span>
                </div>
              </div>
              <div className="p-2 bg-black-fixed text-white rounded-full w-17 h-17 flex items-center justify-center">
                <LayoutPanelTop size={30} className="stroke-action-primary" />
              </div>
            </div>
            <div className="flex items-center justify-between flex-row-reverse p-3 h-full rounded-2xl bg-surface">
              <div className="flex flex-col items-end gap-2">
                <h4 className="text-sm font-normal text-zinc-500">
                  تعداد مالکان
                </h4>
                <div className="text-2xl font-bold flex gap-3">
                  نفر <span>{toPersianNumber(owner?.items.length)}</span>
                </div>
              </div>
              <div className="p-2 bg-black-fixed text-white rounded-full w-17 h-17 flex items-center justify-center">
                <UserRound size={30} className="stroke-action-primary" />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
