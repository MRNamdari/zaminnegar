import { toPersianNumber } from '@/app/util';
import {
  ParcelDetailResponseDto,
  RegionDetailResponseDto,
  BlockDetailResponseDto,
} from '@zaminnegar/api-client';
import { SvgPolygon, toSvgPolygon } from '../../SvgPolygon';
import { easeInOut, motion } from 'motion/react';

type FeatureDetails =
  ParcelDetailResponseDto | RegionDetailResponseDto | BlockDetailResponseDto;

interface CardOverViewProps {
  data: FeatureDetails;
  level: string;
}

export default function OverViewCard({ data, level }: CardOverViewProps) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        scale: 0.95,
      }}
      animate={{
        scale: 1,
        opacity: 1,
      }}
      transition={{
        duration: 0.4,
        ease: easeInOut,
        damping: 20,
        stiffness: 300,
        type: 'spring',
        delay: 0.2,
      }}
      className="bg-surface w-full rounded-xl p-4 grid lg:grid-cols-2 "
    >
      <div className="h-full flex flex-col justify-between items-start shrink-0">
        <span className="text-text text-sm">
          {level === 'parcel' ? (
            <p>قطعه</p>
          ) : level === 'block' ? (
            <p>بلوک</p>
          ) : level === 'region' ? (
            <p>منطقه</p>
          ) : (
            <p>بخش مورد نظر یافت نشد!</p>
          )}
        </span>
        <span className="text-text text-3xl font-semibold mb-5">
          {data.name}
        </span>
        <span className="text-text text-3xl font-semibold">
          {toPersianNumber(data.areaM2 / 10000)}
        </span>
        <span>هکتار</span>
      </div>
      <div className=" w-32 h-32">
        <SvgPolygon
          polygon={toSvgPolygon(data.boundary?.geometry)!}
          className={
            level === 'parcel'
              ? 'fill-map-yellow/20 stroke-map-yellow'
              : level === 'block'
                ? 'fill-map-blue/20 stroke-map-blue'
                : 'fill-map-green/20 stroke-map-green'
          }
        />
      </div>
    </motion.div>
  );
}
