import { useWorkspaceState } from '@/app/features/map-editor';
import { BlockOutlook, ParcelOutlook, RegionOutlook } from './OutLook';
import OverViewParcel from './OverViewParcel';
import OverViewBlock from './OverViewBlock';
import OverViewRegion from './OverViewRegion';
import { motion } from 'motion/react';

export default function LevelDetails() {
  const { features, selectedFeatureId } = useWorkspaceState();

  const selectedFeature = features.features.find(
    (f) => f.id === selectedFeatureId,
  );

  const levelFeature = selectedFeature?.properties.level;

  const hasSelection = !!selectedFeatureId && !!selectedFeature;

  return (
    <motion.div
      animate={{
        opacity: hasSelection ? 1 : 0,
        x: hasSelection ? 0 : -16,
      }}
      transition={{ duration: 0.1, ease: 'easeInOut' }}
      className="h-full max-h-dvh w-full min-w-0 flex flex-col overflow-hidden bg-background rounded-2xl p-5"
      dir="rtl"
    >
      {hasSelection && (
        <>
          {levelFeature === 'parcel' && (
            <>
              <OverViewParcel id={selectedFeatureId} level={levelFeature} />
              <ParcelOutlook id={selectedFeatureId} />
            </>
          )}
          {levelFeature === 'block' && (
            <>
              <OverViewBlock id={selectedFeatureId} level={levelFeature} />
              <BlockOutlook id={selectedFeatureId} />
            </>
          )}
          {levelFeature === 'region' && (
            <>
              <OverViewRegion id={selectedFeatureId} level={levelFeature} />
              <RegionOutlook id={selectedFeatureId} />
            </>
          )}
        </>
      )}
    </motion.div>
  );
}
