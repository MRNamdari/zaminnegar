'use client';

import {
  LayoutPanelLeft,
  LayoutPanelTop,
  ListChevronsDownUp,
  MapPin,
  TextInitial,
  UserRound,
  VectorPolygon,
} from 'lucide-react';
import { SvgPolygon, toSvgPolygon } from '../../dashboard/SvgPolygon';
import { faNum, toPersianNumber } from '@/app/util';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/app/_lib/api.client';
import { motion } from 'motion/react';
import { itemVariants } from '../../animation-variants';
import { toast } from 'react-toastify';

const map = new Map([
  ['active', 'فعال'],
  ['inactive', 'غیر فعال'],
]);

export default function ParcelDetails({ id }: { id: string }) {
  const { data } = useQuery(
    api.get('/parcels/{id}/detail', { path: { id } }).queryOptions,
  );

  const polygonParcel = data?.boundary?.geometry;

    const copyLocationNeshan = () => {
      toast.success('موقعیت مکانی کپی شد.');
      data && navigator.clipboard.writeText(`https://neshan.org/maps/@${data.location.coordinates[1]},${data.location.coordinates[0]},19z`)
    }

    const copyLocationGoogleMap = () => {
      toast.success('موقعیت مکانی کپی شد.');
      data && navigator.clipboard.writeText(`https://www.google.com/maps?q=${data.location.coordinates[1]},${data.location.coordinates[0]}`)
    }

  return (
    <motion.div
      animate="visible"
      role="tabpanel"
      className="mt-10 w-full grid grid-cols-12 gap-4"
    >
      {/* Area */}
      <motion.div
        variants={itemVariants}
        className="left-box col-span-full lg:col-span-4 h-full"
      >
        <div className="bg-black-fixed p-6 flex flex-col items-start w-full justify-between gap-10 h-full rounded-xl">
          <div className="flex items-center gap-2 place-self-end">
            <span className="font-normal text-md text-white">
              مساحت کل قطعه
            </span>
            <span className="p-2 rounded-lg bg-coal-fixed text-action-primary">
              <LayoutPanelTop />
            </span>
          </div>

          <div className="GEOM mx-auto text-action-primary">
          {polygonParcel && <SvgPolygon
              width="200"
              height="200"
              className="fill-action-primary/20 stroke-action-primary stroke-2"
              polygon={toSvgPolygon(polygonParcel)!}
           />}
          </div>

          <div className="flex items-center gap-4 place-self-center">
            <span className="text-white font-normal text-lg">متر مربع</span>
            <h3 className="text-4xl text-action-primary font-bold">
              {toPersianNumber(data?.areaM2)}
            </h3>
          </div>
        </div>
      </motion.div>
      <div className="right-box col-span-full lg:col-span-8">
        <div className="flex flex-col gap-2 mb-3 text-right">
          <h2 className="font-bold text-2xl">مشخصات قطعه</h2>
          <p>اطلاعات شناسایی و محدوده این قطعه</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 grid-rows-2 gap-4">
          <motion.div
            variants={itemVariants}
            className="sm:col-span-3 col-span-2 p-4 rounded-xl bg-surface col-start-1 row-start-1 flex flex-col justify-between font-normal"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">کد قطعه</span>
              <TextInitial />
            </div>

            <span className="break-all sm:text-lg text-sm">{data?.id}</span>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">تعداد مالکان</span>
              <UserRound />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              <span>مالک</span>
              {faNum(data?.ownershipsCount)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-2 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">نام قطعه</span>
              <ListChevronsDownUp />
            </div>

            <div className="flex items-center justify-between mt-5">
              <span
                aria-disabled={data?.status === 'inactive'}
                className="inline-flex rounded-full px-3 py-1 text-xs font-medium bg-green-500/10 text-green-600 aria-disabled:bg-red-600/10 aria-disabled:text-red-600"
              >
                {map.get(data?.status ?? '')}
              </span>
              <strong className="block font-bold text-xl">{data?.name}</strong>
            </div>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="sm:col-start-3 col-start-1 p-4 rounded-xl bg-surface sm:row-start-2 row-start-3 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">منطقه</span>
              <VectorPolygon />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {data?.region.name}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-2 sm:col-start-3 p-4 rounded-xl bg-surface row-start-3 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">نام بلوک</span>
              <LayoutPanelLeft />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {data?.block?.name}
            </strong>
          </motion.div>

          <motion.button
            variants={itemVariants}
            onClick={copyLocationGoogleMap}
            className="neu neu-depth-xs neu-surface-surface neu-interactive col-start-2 p-4 rounded-xl bg-surface sm:row-start-3 row-start-4 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">موقعیت مکانی</span>
              <MapPin />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              گوگل مپ
            </strong>
          </motion.button>

          <motion.button
            variants={itemVariants}
            onClick={copyLocationNeshan}
            className="neu neu-depth-xs neu-surface-surface neu-interactive col-start-1 p-4 rounded-xl bg-surface sm:row-start-3 row-start-4 text-right cursor-pointer"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">موقعیت مکانی</span>
              <MapPin />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              نشان
            </strong>
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
