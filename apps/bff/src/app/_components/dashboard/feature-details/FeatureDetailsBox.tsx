'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Map, Pen } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import type {
  UpdateBlockDto,
  UpdateOwnerDto,
  UpdateParcelDto,
  UpdateRegionDto,
} from '@zaminnegar/api-client';
import { Dialog } from '@/app/_components/Dialog';
import BlocksUpdateForm from '@/app/_components/dashboard/blocks/BlocksUpdateForm';
import ParcelsUpdateForm from '@/app/_components/dashboard/parcels/ParcelsUpdateForm';
import type { ParcelOwnershipShare } from '@/app/_components/dashboard/parcels/ParcelOwnershipEditor';
import RegionsUpdateForm from '@/app/_components/dashboard/regions/RegionsUpdateForm';
import { saveParcelOwnerships } from '@/app/_components/dashboard/parcels/parcel-ownership-actions';
import OwnersUpdateForm from '@/app/_components/dashboard/owners/owners-forms/OwnersUpdateForm';
import type { OwnerParcelShare } from '@/app/_components/dashboard/owners/owners-forms/OwnerParcelsStep';
import { saveOwnerParcelShares } from '@/app/_components/dashboard/owners/owner-parcel-actions';
import { useUpdateBlockMutation } from '@/app/features/blocks/mutation';
import { useUpdateOwnerMutation } from '@/app/features/owners/mutation';
import { useUpdateParcelMutation } from '@/app/features/parcels/mutation';
import { useUpdateRegionMutation } from '@/app/features/regions/mutation';
import { api } from '@/app/_lib/api.client';
import { easeInOut, motion } from 'motion/react';
import {
  FeatureInfoPanel,
  FeatureRelatedPanels,
  FeatureTabList,
  type FeatureDetailsBoxProps,
  type FeatureTab,
} from './FeatureDetailsPanels';

export default function FeatureDetailsBox(props: FeatureDetailsBoxProps) {
  const { data, level } = props;
  const router = useRouter();
  const queryClient = useQueryClient();
  const updateBlockMutation = useUpdateBlockMutation();
  const updateOwnerMutation = useUpdateOwnerMutation();
  const updateParcelMutation = useUpdateParcelMutation();
  const updateRegionMutation = useUpdateRegionMutation();
  const [activeTab, setActiveTab] = useState<FeatureTab>('info');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editStep, setEditStep] = useState<0 | 1>(0);
  const isRegion = level === 'region';
  const isParcel = level === 'parcel';
  const isOwner = level === 'owner';
  const featureName =
    level === 'region'
      ? 'منطقه'
      : level === 'block'
        ? 'بلوک'
        : level === 'parcel'
          ? 'قطعه'
          : 'مالک';
  const blocks = props.level === 'region' ? props.blocks : [];
  const parcels =
    props.level === 'region'
      ? props.parcels
      : props.level === 'block'
        ? props.data.parcels
        : [];
  const ownerships = props.level === 'parcel' ? props.data.ownerships : [];
  const ownerParcels = props.level === 'owner' ? props.parcels : [];
  const tabs: { id: FeatureTab; label: string; count?: number }[] = [
    { id: 'info', label: `اطلاعات ${featureName}` },
    ...(isRegion
      ? [{ id: 'blocks' as const, label: 'لیست بلوک‌ها', count: blocks.length }]
      : []),
    ...(isParcel
      ? [
          {
            id: 'owners' as const,
            label: 'مالکان قطعه',
            count: ownerships.length,
          },
        ]
      : isOwner
        ? [
            {
              id: 'parcels' as const,
              label: 'قطعه‌های مالک',
              count: ownerParcels.length,
            },
          ]
        : [
            {
              id: 'parcels' as const,
              label: 'لیست قطعه‌ها',
              count: parcels.length,
            },
          ]),
  ];

  const invalidateFeatureQueries = async () => {
    const detailQueryKey =
      level === 'region'
        ? api.get('/regions/{id}/detail', { path: { id: data.id } })
            .queryOptions.queryKey
        : level === 'block'
          ? api.get('/blocks/{id}/detail', { path: { id: data.id } })
              .queryOptions.queryKey
          : level === 'parcel'
            ? api.get('/parcels/{id}/detail', { path: { id: data.id } })
                .queryOptions.queryKey
            : api.get('/owners/{id}', { path: { id: data.id } }).queryOptions
                .queryKey;
    const listQueryKey =
      level === 'region'
        ? api.get('/regions').queryOptions.queryKey
        : level === 'block'
          ? api.get('/blocks').queryOptions.queryKey
          : level === 'parcel'
            ? api.get('/parcels').queryOptions.queryKey
            : api.get('/owners').queryOptions.queryKey;
    const invalidations = [
      queryClient.invalidateQueries({ queryKey: listQueryKey }),
      queryClient.invalidateQueries({ queryKey: detailQueryKey }),
      queryClient.invalidateQueries({
        queryKey: ['map-editor', 'features', data.projectId],
      }),
    ];

    if (level === 'parcel') {
      invalidations.push(
        queryClient.invalidateQueries({
          queryKey: api.get('/parcels/{id}/owners', {
            path: { id: data.id },
          }).queryOptions.queryKey,
        }),
      );
    }
    if (level === 'owner') {
      invalidations.push(
        queryClient.invalidateQueries({
          queryKey: api.get('/owners/{id}/parcels', {
            path: { id: data.id },
          }).queryOptions.queryKey,
        }),
        queryClient.invalidateQueries({
          queryKey: api.get('/parcels').queryOptions.queryKey,
        }),
      );
    }

    await Promise.all(invalidations);
  };

  const closeEditDialog = () => {
    setIsEditDialogOpen(false);
    setEditStep(0);
  };

  const finishUpdate = async (successMessage: string) => {
    await invalidateFeatureQueries();
    closeEditDialog();
    toast.success(successMessage);
    router.refresh();
  };

  const handleUpdateBlock = async (value: UpdateBlockDto) => {
    if (level !== 'block') return;

    const result = await updateBlockMutation.mutateAsync({
      id: data.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    await finishUpdate('بلوک با موفقیت ویرایش شد');
  };

  const handleUpdateRegion = async (value: UpdateRegionDto) => {
    if (level !== 'region') return;

    const result = await updateRegionMutation.mutateAsync({
      id: data.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    await finishUpdate('منطقه با موفقیت ویرایش شد');
  };

  const handleUpdateParcel = async (
    value: UpdateParcelDto,
    nextOwnerships: ParcelOwnershipShare[],
    initialOwnerships: ParcelOwnershipShare[],
  ) => {
    if (props.level !== 'parcel') return;

    const parcelId = props.data.id;
    try {
      const result = await updateParcelMutation.mutateAsync({
        id: parcelId,
        value,
      });
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      try {
        await saveParcelOwnerships(parcelId, initialOwnerships, nextOwnerships);
      } catch (error) {
        console.error('خطا در ذخیره مالکین قطعه:', error);
        await invalidateFeatureQueries();
        closeEditDialog();
        toast.error(
          `اطلاعات قطعه ذخیره شد، اما بروزرسانی مالکین کامل نشد${
            error instanceof Error ? `: ${error.message}` : '.'
          }`,
        );
        return;
      }

      await finishUpdate('اطلاعات قطعه و مالکین با موفقیت ویرایش شد');
    } catch (error) {
      console.error('خطا در ویرایش قطعه:', error);
      toast.error(
        error instanceof Error ? error.message : 'ویرایش قطعه ناموفق بود.',
      );
    }
  };

  const handleUpdateOwner = async (
    value: UpdateOwnerDto,
    shares: OwnerParcelShare[],
    initialShares: OwnerParcelShare[],
  ) => {
    if (props.level !== 'owner') return;

    const ownerId = props.data.id;
    try {
      const result = await updateOwnerMutation.mutateAsync({
        id: ownerId,
        value,
      });
      if (!result?.success) {
        toast.error(result?.message ?? 'ویرایش مالک با خطا مواجه شد');
        return;
      }

      try {
        await saveOwnerParcelShares(ownerId, initialShares, shares);
      } catch (error) {
        console.error('خطا در ذخیره سهم قطعه‌های مالک:', error);
        await invalidateFeatureQueries();
        closeEditDialog();
        router.refresh();
        toast.error(
          `اطلاعات مالک ذخیره شد، اما بروزرسانی قطعه‌ها کامل نشد${
            error instanceof Error ? `: ${error.message}` : '.'
          }`,
        );
        return;
      }

      await finishUpdate('اطلاعات مالک و قطعه‌های او با موفقیت ویرایش شد');
    } catch (error) {
      console.error('خطا در ویرایش مالک:', error);
      toast.error(
        error instanceof Error ? error.message : 'ویرایش مالک با خطا مواجه شد',
      );
    }
  };

  return (
    <div dir="rtl" className="bg-background p-4 rounded-xl">
      <div className="flex items-center justify-between gap-2">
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
          className="flex items-center gap-4"
        >
          <FeatureTabList
            level={level}
            activeTab={activeTab}
            tabs={tabs}
            onSelect={setActiveTab}
          />
          {level !== 'owner' && (
            <button
              type="button"
              onClick={() =>
                router.push(`/map?select=${encodeURIComponent(data.id)}`)
              }
              className="p-4 rounded-xl flex items-center gap-3 cursor-pointer bg-surface hover:bg-surface-hover/60 transition duration-300"
            >
              <Map />
              <span className="font-normal">رفتن به نقشه</span>
            </button>
          )}
        </motion.div>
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
            delay: 0.2,
          }}
          type="button"
          onClick={() => {
            setEditStep(0);
            setIsEditDialogOpen(true);
          }}
          className="flex items-center gap-2 p-4 rounded-xl bg-action-primary cursor-pointer text-black-fixed"
        >
          <Pen size={18} />
          <span className="font-normal">ویرایش {featureName}</span>
        </motion.button>
      </div>
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setEditStep(0);
        }}
        title={
          isParcel && editStep === 1
            ? 'مالکان قطعه'
            : isOwner && editStep === 1
              ? 'قطعه‌های مالک'
              : `ویرایش ${featureName}`
        }
        description={
          isParcel && editStep === 1
            ? 'مالکان و درصد سهم هرکدام را مشخص کنید.'
            : isOwner && editStep === 1
              ? 'قطعه‌ها و درصد سهم مالک را مشخص کنید.'
              : `ویرایش اطلاعات ${featureName} ${data.name}`
        }
      >
        {props.level === 'region' ? (
          <RegionsUpdateForm
            region={props.data}
            onUpdate={handleUpdateRegion}
            isOpen={isEditDialogOpen}
          />
        ) : props.level === 'block' ? (
          <BlocksUpdateForm
            block={props.data}
            onUpdate={handleUpdateBlock}
            isOpen={isEditDialogOpen}
          />
        ) : props.level === 'parcel' ? (
          <ParcelsUpdateForm
            parcel={props.data}
            onUpdate={handleUpdateParcel}
            onStepChange={setEditStep}
            isOpen={isEditDialogOpen}
            isSubmitting={updateParcelMutation.isPending}
          />
        ) : (
          <OwnersUpdateForm
            owner={props.data}
            onUpdate={handleUpdateOwner}
            onStepChange={setEditStep}
            isOpen={isEditDialogOpen}
            isSubmitting={updateOwnerMutation.isPending}
          />
        )}
      </Dialog>
      <FeatureInfoPanel
        {...props}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        blockCount={blocks.length}
        parcelCount={parcels.length}
        ownerCount={ownerships.length}
      />
      <FeatureRelatedPanels
        {...props}
        activeTab={activeTab}
        blocks={blocks}
        parcels={parcels}
        ownerParcels={ownerParcels}
        ownerships={ownerships}
      />
    </div>
  );
}
