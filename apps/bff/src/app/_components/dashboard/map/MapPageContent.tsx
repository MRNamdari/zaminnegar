'use client';

import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { fromSafePromise } from 'neverthrow';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { FeatureCreateForm } from '@/app/_components/dashboard/map/FeatureCreateForm';
import SelectedParcels from '@/app/_components/dashboard/map/SelectedParcels';
import {
  DraftConfigurationFlow,
  MapEditor,
  useWorkspaceActions,
  useWorkspaceState,
  useViewState,
  type DraftConfigurationStep,
  type AreaFeature,
} from '@/app/features/map-editor';
import { LEVELS, type Level } from '@/app/features/map-editor/core/schemas';
import LevelDetails from '@/app/_components/dashboard/map/level-details/LevelDetails';
import { ResizableSplit } from '@/app/_components/dashboard/map/ResizableSplit';
import LevelManagement from '@/app/_components/dashboard/map/LevelManagement';
import { ParcelCreateForm } from '@/app/_components/dashboard/map/ParcelCreateForm';
import { ParcelOwnersForm } from '@/app/_components/dashboard/map/ParcelOwnersForm';
import type { FeatureCreateValues } from '@/app/_components/dashboard/map/feature-create-form.types';
import { api } from '@/app/_lib/api.client';
import OwnersTable from '@/app/_components/dashboard/owners/OwnersTable';
import type { OwnerResponseDto as Owner } from '@zaminnegar/api-client';
import { motion } from 'motion/react';
import { usePermissions } from '@/app/features/auth/hooks';
import { Action, Resource } from '@zaminnegar/api/permissions';

export function MapPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const actions = useWorkspaceActions();
  const { isMapReady } = useViewState();
  const { activeLevel, features, selectedFeatureId } = useWorkspaceState();
  const [ownerFilterId, setOwnerFilterId] = useState<string | null>(null);
  const handledCreateLevel = useRef<string | null>(null);
  const handledSelectFeatureId = useRef<string | null>(null);
  const ownerFilterIdRef = useRef<string | null>(null);

  const can = usePermissions();

  const ownerPermissions = {
    update: can(Resource.owner, Action.update),
    delete: can(Resource.owner, Action.delete),
    read: can(Resource.owner, Action.read),
  }

  const permissionsParcel = {
    read: can(Resource.parcel, Action.read),
  }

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
        router.replace('/dashboard/map');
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

    router.replace('/dashboard/map');
  }, [actions, activeLevel, isMapReady, router, searchParams]);

  useEffect(() => {
    const requestedFeatureId = searchParams.get('select');
    if (!requestedFeatureId) {
      handledSelectFeatureId.current = null;
      return;
    }

    if (!isMapReady || handledSelectFeatureId.current === requestedFeatureId) {
      return;
    }

    const feature = features.features.find(
      (item) => item.id === requestedFeatureId,
    );
    if (!feature) return;

    handledSelectFeatureId.current = requestedFeatureId;
    const selectResult = actions.selectFeature(requestedFeatureId);
    if (selectResult.isErr()) {
      toast.error('انتخاب بلوک روی نقشه ممکن نشد');
      router.replace('/dashboard/map');
      return;
    }

    const focusResult = actions.focusFeature(requestedFeatureId);
    if (focusResult.isErr()) {
      toast.error('نمایش بلوک روی نقشه ممکن نشد');
    }
    router.replace('/dashboard/map');
  }, [actions, features.features, isMapReady, router, searchParams]);

  const selectedFeature = features.features.find(
    (f) => f.id === selectedFeatureId,
  );

  const handleOwnerRowClick = async (owner: Owner) => {
    if (ownerFilterIdRef.current === owner.id) {
      ownerFilterIdRef.current = null;
      setOwnerFilterId(null);
      actions.setVisibleFeatureIds(null);
      return;
    }

    ownerFilterIdRef.current = owner.id;
    setOwnerFilterId(owner.id);
    actions.setVisibleFeatureIds(new Set());

    const result = await fromSafePromise(
      queryClient.fetchQuery(
        api.get('/owners/{id}/parcels', { path: { id: owner.id } })
          .queryOptions,
      ),
    );

    result.match(
      (ownerships) => {
        if (ownerFilterIdRef.current !== owner.id) return;
        actions.setVisibleFeatureIds(
          new Set(ownerships.map(({ parcelId }) => parcelId)),
        );
      },
      (error) => {
        if (ownerFilterIdRef.current !== owner.id) return;

        console.error('خطا در دریافت قطعات مالک:', error);
        ownerFilterIdRef.current = null;
        setOwnerFilterId(null);
        actions.setVisibleFeatureIds(null);
        toast.error('دریافت اراضی مالک با خطا مواجه شد');
      },
    );
  };

  const hasSelection = !!selectedFeatureId && !!selectedFeature;
  const parcelSteps: DraftConfigurationStep<FeatureCreateValues>[] = [
    {
      id: 'parcel-information',
      label: 'مشخصات قطعه',
      description: 'اطلاعات اولیه قطعه جدید را وارد کنید.',
      component: ParcelCreateForm,
    },
    {
      id: 'parcel-owners',
      label: 'مالکان قطعه',
      description:
        'اختصاص مالک اختیاری است؛ در صورت نیاز مالکان و درصد سهم هرکدام را مشخص کنید.',
      component: ParcelOwnersForm,
    },
  ];
  const featureSteps: DraftConfigurationStep<FeatureCreateValues>[] = [
    {
      id: 'feature-information',
      label: 'مشخصات محدوده',
      description: 'اطلاعات اولیه محدوده جدید را وارد کنید.',
      component: FeatureCreateForm,
    },
  ];

  const assignParcelOwners = async (
    feature: AreaFeature,
    values: Readonly<Partial<FeatureCreateValues>>,
  ) => {
    if (feature.properties.level !== 'parcel' || !('ownerships' in values)) {
      return;
    }

    const ownerships = values.ownerships;
    if (!ownerships?.length) return;

    try {
      for (const ownership of ownerships) {
        await api.client.post('/parcels/{id}/owners', {
          path: { id: feature.id },
          body: ownership,
        });
      }
      await queryClient.invalidateQueries({
        queryKey: api.get('/owners').queryOptions.queryKey,
        refetchType: 'all',
      });
      toast.success('قطعه و مالکان آن با موفقیت ثبت شدند.');
    } catch (error) {
      console.error('خطا در ثبت مالکان قطعه:', error);
      await queryClient.invalidateQueries({
        queryKey: api.get('/owners').queryOptions.queryKey,
        refetchType: 'all',
      });
      toast.error(
        error instanceof Error
          ? error.message
          : 'قطعه ثبت شد، اما ثبت مالکیت‌ها با خطا مواجه شد.',
      );
    }
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Level Details */}
      <motion.div
        className="h-full min-w-0 shrink-0 overflow-hidden"
        animate={{
          flexBasis: hasSelection ? '25%' : '0%',
          opacity: hasSelection ? 1 : 0,
        }}
        transition={{ duration: 0.5, ease: 'easeInOut' }}
        style={{
          pointerEvents: hasSelection ? 'auto' : 'none',
        }}
        aria-hidden={!hasSelection}
      >
        <div
          className={`
            h-full w-full min-w-0
            overflow-y-auto scrollbar-gutter-stable
            px-4 pr-0 py-3 pt-0
          `}
        >
          <LevelDetails />
        </div>
      </motion.div>

      {/* Map & Table */}
      <div
        className={`
            h-full min-w-0 flex-1
            transition-[padding]
            duration-500
            ease-[cubic-bezier(0.22,1,0.36,1)]
            px-4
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
                      dir="rtl"
                      className="h-fit max-h-125 overflow-hidden py-1 bg-background min-w-2xs rounded-xl absolute top-3 right-3"
                    >
                      <LevelManagement />
                    </div>
                  ),
                }}
              />

              <DraftConfigurationFlow
                steps={activeLevel === 'parcel' ? parcelSteps : featureSteps}
                dialogClassName={
                  activeLevel === 'parcel' ? 'sm:max-w-3xl' : undefined
                }
                onComplete={assignParcelOwners}
              />
            </>
          }
          secondClassName="flex"
          second={
            <div className="flex gap-3 w-full pb-3">
              <div className="w-3/4 h-full bg-background overflow-hidden py-3 rounded-xl">
                <div className="h-full overflow-y-scroll">
                  {ownerPermissions.read && (
                  <OwnersTable
                    permission={ownerPermissions}
                    page={1}
                    limit={20}
                    search=""
                    showSearch={false}
                    onRowClick={handleOwnerRowClick}
                    selectedOwnerId={ownerFilterId}
                  />
                  )}
                </div>
              </div>

              <div className="w-1/4 rounded-xl bg-background overflow-hidden py-3">
                {permissionsParcel.read && (
                <SelectedParcels />
                )}
              </div>
            </div>
          }
        />
      </div>
    </div>
  );
}
