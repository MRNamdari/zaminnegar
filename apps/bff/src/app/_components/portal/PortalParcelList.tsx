'use client';

import { OwnershipWithParcelResponseDto as OwnerShip } from '@zaminnegar/api-client';
import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { containerVariants, itemVariants } from '../animation-variants';
import { toPersianNumber } from '@/app/util';
import { SvgPolygon, toSvgPolygon } from '../dashboard/SvgPolygon';
import Link from 'next/link';

const map = new Map([
  ['active', 'فعال'],
  ['inactive', 'غیر فعال'],
  ['pending', 'در انتظار تایید'],
]);

export function PortalParcelItem({
  ownership,
  children,
}: {
  ownership: OwnerShip;
  children: React.ReactNode;
}) {
  const { parcel, sharePct } = ownership;
  const MotionLink = motion(Link);
  return (
    <MotionLink
      variants={itemVariants}
      key={parcel.id}
      href={`/portal/parcels/${parcel.id}`}
      className="flex flex-col justify-between gap-4 rounded-xl bg-surface hover:bg-surface-hover transition duration-300 cursor-pointer p-4"
    >
      <div className="flex shrink-0 items-center justify-center rounded-xl overflow-hidden bg-black-fixed text-action-primary">
        {children}
      </div>
      <div className="flex min-w-0 flex-col gap-3">

        <div className="flex items-center justify-between gap-3">
        <h3 className="truncate font-semibold text-right text-md xl:text-2xl">{parcel.name}</h3>
            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium bg-green-500/10 text-green-600 ${
              parcel.status === 'active' ? 'bg-map-green/20 text-map-green'
              : 'bg-map-orange/20 text-map-orange'
            }`}>
              {map.get(parcel.status)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
          <span className="text-sm">
            {toPersianNumber(parcel.areaM2)} متر مربع
          </span>

            <span className="flex items-center justify-center rounded-lg bg-black-fixed px-3 py-1 text-xs font-medium text-action-primary">
              سهم مالک {toPersianNumber(sharePct)}٪
            </span>
        </div>
      </div>

    </MotionLink>
  );
}

export default function PortalParcelList({
  children,
}: {
  children?: React.ReactNode;
}) {
  return (
    <div dir="rtl" role="tabpanel" className="mt-10 flex flex-col gap-2.5">
      <h2 className="font-bold text-2xl">لیست قطعه های من</h2>
      <motion.div
        variants={containerVariants}
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {children}
      </motion.div>
    </div>
  );
}
