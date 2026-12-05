import { useMemo } from 'react';
import {
  useWorkspaceActions,
  useWorkspaceState,
} from '@/app/features/map-editor';
import { faNum } from '@/app/util';
import { SvgPolygon } from '@/app/_components/dashboard/SvgPolygon';
import { MousePointer2 } from 'lucide-react';
import { easeInOut, motion } from 'motion/react';
export default function SelectedParcels() {
  const actions = useWorkspaceActions();
  const { features, selectedFeatureId } = useWorkspaceState();
  const selectedFeature = features.features.find(
    (f) => f.id === selectedFeatureId,
  );

  const parcels = useMemo(() => {
    if (!selectedFeature) return [];

    const parentIds = new Set([selectedFeature.id]);
    if (selectedFeature.properties.level === 'region') {
      features.features
        .filter(
          (feature) =>
            feature.properties.level === 'block' &&
            feature.properties.parentId === selectedFeature.id,
        )
        .forEach((block) => parentIds.add(block.id));
    }

    return features.features.filter(
      (feature) =>
        feature.properties.level === 'parcel' &&
        typeof feature.properties.parentId === 'string' &&
        parentIds.has(feature.properties.parentId),
    );
  }, [features.features, selectedFeature]);

  return (
    <div
      className="flex h-full min-h-0 flex-col gap-3 p-4 overflow-y-scroll"
      dir="rtl"
    >
      <div className="flex shrink-0 items-center gap-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-action-primary text-black-fixed">
          <MousePointer2 aria-hidden="true" size={14} />
        </span>
        <h3 className="text-sm font-semibold">
          {selectedFeature
            ? `قطعات ${
                selectedFeature.properties.level === 'block'
                  ? 'بلوک'
                  : selectedFeature.properties.level === 'region'
                    ? 'منطقه'
                    : 'اراضی'
              } انتخاب‌شده`
            : 'قطعات اراضی انتخاب‌شده'}
        </h3>
        <span className="mr-auto rounded-md bg-surface-raised px-2 py-1 text-[10px] text-text">
          {faNum(parcels.length)} قطعه
        </span>
      </div>

      <div className="grid min-h-0 flex-1 auto-rows-22 grid-cols-2 content-start gap-3">
        {parcels.length > 0 ? (
          parcels.map((parcel, index) => (
            <motion.button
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
                delay: index * 0.12,
              }}
              key={parcel.id}
              type="button"
              onClick={() => {
                actions.focusFeature(parcel.id);
              }}
              className="relative flex min-w-0 flex-col justify-between rounded-lg bg-surface p-3 text-right transition-colors hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-map-yellow"
              title={parcel.properties.name}
            >
              <span className="truncate text-base font-medium">
                {parcel.properties.name}
              </span>

              <span className="absolute left-3 top-1/2 flex h-10 w-12 -translate-y-1/2 items-center justify-center">
                <SvgPolygon
                  polygon={parcel.geometry}
                  width="40px"
                  height="30px"
                  stroke="var(--map-yellow)"
                  strokeWidth={2}
                  fill="color-mix(in srgb, var(--map-yellow) 20%, transparent)"
                />
              </span>

              <span className="text-sm text-text">
                {faNum((parcel.properties.areaHa ?? 0).toFixed(2))} هکتار
              </span>
            </motion.button>
          ))
        ) : (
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
            className="col-span-2 flex items-center justify-center text-center text-xs text-text"
          >
            {selectedFeature
              ? 'قطعه‌ای برای این اراضی پیدا نشد'
              : 'برای مشاهده قطعات، ابتدا یک بلوک یا منطقه انتخاب کنید'}
          </motion.div>
        )}
      </div>
    </div>
  );
}
