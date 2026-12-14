'use client'

import { OwnershipWithParcelResponseDto as OwnerShips } from "@zaminnegar/api-client";
import { motion } from 'motion/react';
import { useRouter } from "next/navigation";
import { containerVariants, itemVariants } from "../animation-variants";
import { toPersianNumber } from "@/app/util";
import { SvgPolygon, toSvgPolygon } from "../dashboard/SvgPolygon";

const map = new Map([
  ['active', 'فعال'],
  ['inactive', 'غیر فعال'],
  ['pending', 'در انتظار تایید'],
]);

export default function PortalParcelList({ parcels }: { parcels:OwnerShips[] }) {
  const router = useRouter();

  return (
    <div dir="rtl" role="tabpanel" className="mt-10 flex flex-col gap-2.5">
      <h2 className="font-bold text-2xl">لیست قطعه های من</h2>

      <motion.div
        variants={containerVariants}
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {/* Parcel 1 */}
      {parcels.map(({parcel,sharePct}) => {
          return (
            <motion.button
              variants={itemVariants}
              key={parcel.id}
              onClick={() => router.push(`/dashboard/parcels/${parcel.id}`)}
              className="flex items-center justify-between gap-4 rounded-xl bg-surface hover:bg-surface-hover transition duration-300 cursor-pointer p-4"
            >
              <div className="flex min-w-0 flex-col gap-3">
                <h3 className="truncate font-semibold text-right">
                  {parcel.name}
                </h3>

                <div className="flex flex-wrap flex-col items-center gap-3">
                  <span className="text-sm">
                    {toPersianNumber(parcel.areaM2)} متر مربع
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex rounded-full px-3 py-1 text-xs font-medium bg-green-500/10 text-green-600">
                      {map.get(parcel.status)}
                    </span>

                    <span className="flex items-center justify-center rounded-lg bg-black-fixed px-3 py-1 text-xs font-medium text-action-primary">
                      سهم مالک {toPersianNumber(sharePct)}٪
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-center rounded-xl bg-black-fixed p-4 text-action-primary">

                  <SvgPolygon
                    width="50"
                    height="50"
                    className="fill-action-primary/20 stroke-action-primary stroke-2"
                    polygon={toSvgPolygon(parcel.boundary?.geometry)}
                  />

              </div>
            </motion.button>
          );
        })}
      </motion.div>
    </div>
  );
}
