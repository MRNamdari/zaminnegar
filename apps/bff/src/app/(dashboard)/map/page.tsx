
'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { MapWorkspace } from '@/app/_components/dashboard/map/MapWorkspace';
import { FeatureCreateForm } from '@/app/_components/dashboard/map/FeatureCreateForm';
import SelectedParcels from '@/app/_components/dashboard/map/SelectedParcels';
import SelectedParcelsOwnersTable from '@/app/_components/dashboard/map/SelectedParcelsOwnersTable';
import {
  DraftConfigurationFlow,
  MapEditor,
  useWorkspaceActions,
  useWorkspaceState,
  useViewState,
} from '@/app/features/map-editor';
import LevelDetails from '@/app/_components/dashboard/map/level-details/LevelDetails';
import { ResizableSplit } from '@/app/_components/dashboard/map/ResizableSplit';
import { Table } from '@/app/_components/dashboard/table/Table';

export default function MapPage() {
  return (
    <MapWorkspace>
      <MapPageContent />
    </MapWorkspace>
  );
}

function MapPageContent() {
  const router = useRouter();
  const actions = useWorkspaceActions();
  const { isMapReady } = useViewState();
  const { activeLevel, features, selectedFeatureId } = useWorkspaceState();
  const handledRegionCreate = useRef(false);

  useEffect(() => {
    const createLevel = new URLSearchParams(window.location.search).get(
      'create',
    );
    if (
      createLevel !== 'region' ||
      !isMapReady ||
      handledRegionCreate.current
    ) {
      return;
    }

    if (activeLevel !== 'region') {
      const levelResult = actions.setActiveLevel('region');
      if (levelResult.isErr()) {
        handledRegionCreate.current = true;
        toast.error('شروع رسم منطقه ممکن نشد');
        router.replace('/map');
      }
      return;
    }

    handledRegionCreate.current = true;
    const toolResult = actions.setActiveTool('polygon');
    if (toolResult.isErr()) {
      toast.error('ابزار رسم منطقه فعال نشد');
    } else {
      toast.info('مرز منطقه را روی نقشه رسم کنید');
    }

    router.replace('/map');
  }, [actions, activeLevel, isMapReady, router]);

  const selectedFeature = features.features.find(
    (f) => f.id === selectedFeatureId,
  );

  const hasSelection = !!selectedFeatureId && !!selectedFeature;

  return (
    <div className="flex h-full overflow-hidden">

      {/* Level Details */}
      <div
        className={`
          h-full shrink-0 overflow-hidden
          transition-[width,flex-basis,opacity]
          duration-500
          ease-[cubic-bezier(0.22,1,0.36,1)]
          ${
            hasSelection
              ? 'w-1/4 basis-1/4 opacity-100'
              : 'w-0 basis-0 opacity-0'
          }
        `}
        style={{
          pointerEvents: hasSelection ? 'auto' : 'none',
        }}
        aria-hidden={!hasSelection}
      >
        <div
          className={`
            h-full w-[calc(25vw)]
            overflow-y-auto scrollbar-gutter-stable
            px-5 -mt-3 pt-3
            transition-transform duration-500
            ease-[cubic-bezier(0.22,1,0.36,1)]
            ${
              hasSelection
                ? 'translate-x-0'
                : '-translate-x-4'
            }
          `}
        >
          <LevelDetails />
        </div>
      </div>

      {/* Map & Table */}
      <div
        className={`
          h-full min-w-0 flex-1
          transition-[padding]
          duration-500
          ease-[cubic-bezier(0.22,1,0.36,1)]
          px-5
        `}
      >
        <ResizableSplit
          className="h-full w-full"
          collapsible="second"
          collapseAt={200}
          direction="vertical"
          size={{ panel: 'first', initial: '70%' }}
          firstClassName="rounded-xl"
          first={
            <>
              <MapEditor />

              <DraftConfigurationFlow
                steps={[
                  {
                    id: 'feature-information',
                    label: 'مشخصات محدوده',
                    description: 'اطلاعات اولیه محدوده جدید را وارد کنید.',
                    component: FeatureCreateForm,
                  },
                ]}
              />
            </>
          }
          secondClassName="flex"
          second={
            <>
              {/* add table owners ----- */}

              <div className="border border-border rounded-lg">
                <SelectedParcels />
              </div>
            </>
          }
        />
      </div>
    </div>
  );
}
