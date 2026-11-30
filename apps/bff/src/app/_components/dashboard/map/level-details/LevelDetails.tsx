import {
  useWorkspaceActions,
  useWorkspaceState,
} from '@/app/features/map-editor';
import {ParcelOutlook,BlockOutlook,RegionOutlook} from './OutLook';
import OverViewParcel from './OverViewParcel';
import OverViewBlock from './OverViewBlock';
import OverViewRegion from './OverViewRegion';
import { PanelLeftClose } from 'lucide-react';

export default function LevelDetails() {
  const { features, selectedFeatureId } = useWorkspaceState();
  const { clearSelection } = useWorkspaceActions();

  const selectedFeature = features.features.find(
    (f) => f.id === selectedFeatureId,
  );

  const levelFeature = selectedFeature?.properties.level;

  const hasSelection = !!selectedFeatureId && !!selectedFeature;

  return (
    <div
      className={`
        h-full flex flex-col bg-background rounded-3xl
        overflow-hidden transition-all duration-500 ease-in-out
        ${hasSelection ? 'w-full p-5 opacity-100' : 'w-0 p-0 opacity-0'}
      `}
      dir="rtl"
    >
      {hasSelection && (
        <>
          <button
            onClick={() => clearSelection()}
            className="w-fit mb-3 cursor-pointer"
          >
            <PanelLeftClose className='text-surface-muted' />
          </button>
          {levelFeature === 'parcel' && (<>
            <OverViewParcel id={selectedFeatureId} level={levelFeature} />
            <ParcelOutlook id={selectedFeatureId}/>
          </>)}
          {levelFeature === 'block' && (<>
            <OverViewBlock id={selectedFeatureId} level={levelFeature} />
            <BlockOutlook id={selectedFeatureId}/>
          </>)}
          {levelFeature === 'region' && (<>
            <OverViewRegion id={selectedFeatureId} level={levelFeature} />
            <RegionOutlook id={selectedFeatureId}/>
          </>)}
        </>
      )}
    </div>
  );
}
