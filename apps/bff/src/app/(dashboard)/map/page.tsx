'use client';

import { useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { MapWorkspace } from '@/app/_components/dashboard/map/MapWorkspace';
import { FeatureCreateForm } from '@/app/_components/dashboard/map/FeatureCreateForm';
import SelectedParcels from '@/app/_components/dashboard/map/SelectedParcels';
import {
  DraftConfigurationFlow,
  MapEditor,
  useWorkspaceActions,
  useWorkspaceState,
  useViewState,
} from '@/app/features/map-editor';
import { LEVELS, type Level } from '@/app/features/map-editor/core/schemas';
import LevelDetails from '@/app/_components/dashboard/map/level-details/LevelDetails';
import { ResizableSplit } from '@/app/_components/dashboard/map/ResizableSplit';
import LevelManagement from '@/app/_components/dashboard/map/LevelManagement';

export default function MapPage() {
  return (
    <MapWorkspace>
      <MapPageContent />
    </MapWorkspace>
  );
}

function MapPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const actions = useWorkspaceActions();
  const { isMapReady } = useViewState();
  const { activeLevel, features, selectedFeatureId } = useWorkspaceState();
  const handledCreateLevel = useRef<string | null>(null);

  useEffect(() => {
    const requestedLevel = searchParams.get('create');
    const createLevel: Level | null =
      LEVELS.find((level) => level === requestedLevel) ?? null;

    if (!createLevel) {
      handledCreateLevel.current = null;
      return;
    }

    if (!isMapReady || handledCreateLevel.current === createLevel) {
      return;
    }

    if (activeLevel !== createLevel) {
      const levelResult = actions.setActiveLevel(createLevel);
      if (levelResult.isErr()) {
        handledCreateLevel.current = createLevel;
        const levelName = { region: 'منطقه', block: 'بلوک', parcel: 'قطعه' }[
          createLevel
        ];
        toast.error(`شروع رسم ${levelName} ممکن نشد`);
        router.replace('/map');
      }
      return;
    }

    handledCreateLevel.current = createLevel;
    const toolResult = actions.setActiveTool('polygon');
    const levelName = { region: 'منطقه', block: 'بلوک', parcel: 'قطعه' }[
      createLevel
    ];
    if (toolResult.isErr()) {
      toast.error(`ابزار رسم ${levelName} فعال نشد`);
    } else {
      toast.info(`مرز ${levelName} را روی نقشه رسم کنید`);
    }

    router.replace('/map');
  }, [actions, activeLevel, isMapReady, router, searchParams]);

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
            ${hasSelection ? 'translate-x-0' : '-translate-x-4'}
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
              <MapEditor
                components={{
                  children: (
                    <div
                      dir='rtl'
                      className="bg-surface min-w-2xs rounded-xl absolute top-3 right-3"
                    >
                      <LevelManagement/>
                    </div>
                  ),
                }}
              />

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
