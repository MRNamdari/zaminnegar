import { toPersianNumber } from '@/app/util';
import {
  BlockDetailResponseDto,
  ParcelDetailResponseDto,
  RegionDetailResponseDto,
  UpdateBlockDto,
  UpdateParcelDto,
  UpdateRegionDto,
} from '@zaminnegar/api-client';
import { useState } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { Copy, Pencil, Trash } from 'lucide-react';
import { toast } from 'react-toastify';
import { api } from '@/app/_lib/api.client';
import DialogPopup from '@/app/_components/DeletePopup';
import { Dialog } from '@/app/_components/Dialog';
import RegionsUpdateForm from '@/app/_components/dashboard/regions/RegionsUpdateForm';
import BlocksUpdateForm from '@/app/_components/dashboard/blocks/BlocksUpdateForm';
import ParcelsUpdateForm from '@/app/_components/dashboard/parcels/ParcelsUpdateForm';
import type { ParcelOwnershipShare } from '@/app/_components/dashboard/parcels/ParcelOwnershipEditor';
import { saveParcelOwnerships } from '@/app/_components/dashboard/parcels/parcel-ownership-actions';
import {
  useDeleteRegionMutation,
  useUpdateRegionMutation,
} from '@/app/features/regions/mutation';
import {
  useDeleteBlockMutation,
  useUpdateBlockMutation,
} from '@/app/features/blocks/mutation';
import {
  useDeleteParcelMutation,
  useUpdateParcelMutation,
} from '@/app/features/parcels/mutation';
import {
  useWorkspaceActions,
  useWorkspaceState,
  type AreaCollection,
} from '@/app/features/map-editor';
import { easeInOut, motion } from 'motion/react';
import { fromPromise } from 'neverthrow';
import { usePermissions } from '@/app/features/auth/hooks';
import { Action, Resource } from '@zaminnegar/api/permissions';

type OverViewInfoPrCardProps =
  | {
      data: ParcelDetailResponseDto;
      level: 'parcel';
    }
  | {
      data: BlockDetailResponseDto;
      level: 'block';
    }
  | {
      data: RegionDetailResponseDto;
      level: 'region';
    };

const levelResources = {
  parcel: Resource.parcel,
  block: Resource.block,
  region: Resource.region,
} satisfies Record<OverViewInfoPrCardProps['level'], Resource>;

function OverViewInfoCard({ data, level }: OverViewInfoPrCardProps) {
  let cards: React.ReactNode;

  switch (level) {
    case 'region':
      cards = (
        <>
          <div className="w-1/2 p-5 flex items-center justify-between bg-surface rounded-xl">
            <span className="text-sm font-medium">تعداد بلوک</span>
            <span className="text-2xl font-semibold">
              {toPersianNumber(data.blocks.length)}
            </span>
          </div>
          <div className="w-1/2 p-5 flex items-center justify-between bg-surface rounded-xl">
            <span className="text-sm font-medium">تعداد قطعه</span>
            <span className="text-2xl font-semibold">
              {toPersianNumber(data.parcels.length)}
            </span>
          </div>
        </>
      );
      break;

    case 'block':
      cards = (
        <>
          <div className="w-1/2 p-5 flex items-center justify-between bg-surface rounded-xl">
            <span className="text-sm font-medium">نام منطقه</span>
            <span className="text-2xl font-semibold">{data.region?.name}</span>
          </div>
          <div className="w-1/2 p-5 flex items-center justify-between bg-surface rounded-xl">
            <span className="text-sm font-medium">تعداد قطعه</span>
            <span className="text-2xl font-semibold">
              {toPersianNumber(data.parcels.length)}
            </span>
          </div>
        </>
      );
      break;

    case 'parcel':
      cards = (
        <>
          <div className="w-1/2 p-5 flex items-center justify-between bg-surface rounded-xl">
            <span className="text-sm font-medium">نام منطقه</span>
            <span className="text-2xl font-semibold">{data.region?.name}</span>
          </div>
          <div className="w-1/2 p-5 flex items-center justify-between bg-surface rounded-xl">
            <span className="text-sm font-medium">نام بلوک</span>
            <span className="text-2xl font-semibold">{data.block?.name}</span>
          </div>
        </>
      );
      break;
  }

  return (
    <div className="w-full flex items-center justify-between gap-5">
      {cards}
    </div>
  );
}

export default function OverViewInfo(props: OverViewInfoPrCardProps) {
  const queryClient = useQueryClient();
  const { clearSelection } = useWorkspaceActions();
  const { editableFeatureIds } = useWorkspaceState();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editStep, setEditStep] = useState<0 | 1>(0);
  const updateRegionMutation = useUpdateRegionMutation();
  const deleteRegionMutation = useDeleteRegionMutation();
  const updateBlockMutation = useUpdateBlockMutation();
  const deleteBlockMutation = useDeleteBlockMutation();
  const updateParcelMutation = useUpdateParcelMutation();
  const deleteParcelMutation = useDeleteParcelMutation();

  const levelFeatures = {
    parcel: 'قطعه',
    block: 'بلوک',
    region: 'منطقه',
  };
  const levelFeature = levelFeatures[props.level];
  const isEditable = editableFeatureIds.has(props.data.id);
  const can = usePermissions();
  const permissions = {
    update: can(levelResources[props.level], Action.update),
    delete: can(levelResources[props.level], Action.delete),
  };

  const closeEditDialog = (open: boolean) => {
    setIsEditDialogOpen(open);
    if (!open) setEditStep(0);
  };

  const updateMapFeatureName = (id: string, name: string) => {
    queryClient.setQueriesData<AreaCollection>(
      { queryKey: ['map-editor', 'features'] },
      (current) =>
        current
          ? {
              ...current,
              features: current.features.map((feature) =>
                feature.id === id
                  ? {
                      ...feature,
                      properties: { ...feature.properties, name },
                    }
                  : feature,
              ),
            }
          : current,
    );
  };

  const removeMapFeature = (id: string) => {
    queryClient.setQueriesData<AreaCollection>(
      { queryKey: ['map-editor', 'features'] },
      (current) =>
        current
          ? {
              ...current,
              features: current.features.filter((feature) => feature.id !== id),
            }
          : current,
    );
  };

  const invalidateLevelQueries = async (id: string) => {
    const queries: QueryKey[] = [
      ['map-editor', 'features'],
      api.get('/regions').queryOptions.queryKey,
      api.get('/blocks').queryOptions.queryKey,
      api.get('/parcels').queryOptions.queryKey,
    ];

    if (props.level === 'region') {
      queries.push(
        api.get('/regions/{id}/detail', { path: { id } }).queryOptions.queryKey,
      );
    } else if (props.level === 'block') {
      queries.push(
        api.get('/blocks/{id}/detail', { path: { id } }).queryOptions.queryKey,
      );
    } else {
      queries.push(
        api.get('/parcels/{id}/detail', { path: { id } }).queryOptions.queryKey,
        api.get('/parcels/{id}/owners', { path: { id } }).queryOptions.queryKey,
      );
    }

    await Promise.all(
      queries.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
  };

  const handleUpdateRegion = async (value: UpdateRegionDto) => {
    if (props.level !== 'region') return;

    const result = await updateRegionMutation.mutateAsync({
      id: props.data.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    if (value.name !== undefined) {
      updateMapFeatureName(props.data.id, value.name);
    }
    await invalidateLevelQueries(props.data.id);
    closeEditDialog(false);
    toast.success('منطقه با موفقیت ویرایش شد');
  };

  const handleUpdateBlock = async (value: UpdateBlockDto) => {
    if (props.level !== 'block') return;

    const result = await updateBlockMutation.mutateAsync({
      id: props.data.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    if (value.name !== undefined) {
      updateMapFeatureName(props.data.id, value.name);
    }
    await invalidateLevelQueries(props.data.id);
    closeEditDialog(false);
    toast.success('بلوک با موفقیت ویرایش شد');
  };

  const handleUpdateParcel = async (
    value: UpdateParcelDto,
    ownerships: ParcelOwnershipShare[],
    initialOwnerships: ParcelOwnershipShare[],
  ) => {
    if (props.level !== 'parcel') return;

    const parcelId = props.data.id;
    const updateResult = await fromPromise(
      (async () => {
        const result = await updateParcelMutation.mutateAsync({
          id: parcelId,
          value,
        });
        if (!result.success) {
          toast.error(result.message);
          return;
        }

        if (value.name !== undefined) {
          updateMapFeatureName(parcelId, value.name);
        }

        const ownershipResult = await fromPromise(
          saveParcelOwnerships(parcelId, initialOwnerships, ownerships),
          (error) => error,
        );
        if (ownershipResult.isErr()) {
          console.error('خطا در ذخیره مالکین قطعه:', ownershipResult.error);
          await invalidateLevelQueries(parcelId);
          closeEditDialog(false);
          toast.error(
            `اطلاعات قطعه ذخیره شد، اما بروزرسانی مالکین کامل نشد${
              ownershipResult.error instanceof Error
                ? `: ${ownershipResult.error.message}`
                : '.'
            }`,
          );
          return;
        }

        await invalidateLevelQueries(parcelId);
        closeEditDialog(false);
        toast.success('اطلاعات قطعه و مالکین با موفقیت ویرایش شد');
      })(),
      (error) => error,
    );

    if (updateResult.isErr()) {
      console.error('خطا در ویرایش قطعه:', updateResult.error);
      toast.error(
        updateResult.error instanceof Error
          ? updateResult.error.message
          : 'ویرایش قطعه ناموفق بود.',
      );
    }
  };

  const handleConfirmDelete = async () => {
    let message: string;

    if (props.level === 'region') {
      const result = await deleteRegionMutation.mutateAsync(props.data.id);
      if (!result.success) {
        toast.error(result.message);
        throw new Error(result.message);
      }
      removeMapFeature(props.data.id);
      message = 'منطقه با موفقیت حذف شد';
    } else if (props.level === 'block') {
      const result = await deleteBlockMutation.mutateAsync(props.data.id);
      if (!result.success) {
        toast.error(result.message);
        throw new Error(result.message);
      }
      removeMapFeature(props.data.id);
      message = 'بلوک با موفقیت حذف شد';
    } else {
      const result = await deleteParcelMutation.mutateAsync(props.data.id);
      if (!result.success) {
        toast.error(result.message);
        throw new Error(result.message);
      }
      removeMapFeature(props.data.id);
      message = 'قطعه با موفقیت حذف شد';
    }

    clearSelection();
    setIsDeleteDialogOpen(false);
    await invalidateLevelQueries(props.data.id);
    toast.success(message);
  };

  const copyIdFeature = () => {
    toast.success('شناسه کپی شد.');
    navigator.clipboard.writeText(props.data.id);
  };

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
        delay: 0.3,
      }}
      className="w-full flex flex-col gap-7 mt-4"
    >
      <div className="w-full flex items-center justify-between gap-5">
        {permissions.delete && (
          <button
            type="button"
            onClick={() => setIsDeleteDialogOpen(true)}
            title={isEditable ? 'حذف' : 'برای حذف ابتدا حالت ویرایش را فعال کنید'}
            disabled={!isEditable}
            className="flex items-center gap-2 w-content p-4 rounded-xl bg-action-error/20 text-base font-medium text-white transition duration-300 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash stroke="var(--app-error)" />
          </button>
        )}
        {permissions.update && (
          <button
            type="button"
            onClick={() => {
              setEditStep(0);
              setIsEditDialogOpen(true);
            }}
            className="flex items-center justify-start gap-2 w-full p-4 rounded-xl bg-action-secondary text-base font-medium text-white transition duration-300 cursor-pointer disabled:bg-action-primary/50 disabled:cursor-not-allowed"
          >
            <Pencil stroke="var(--app-primary)" />
            ویرایش {levelFeature}
          </button>
        )}
      </div>
      <div className="flex items-center justify-between">
        <span className="font-normal text-sm">شناسه یکتا:</span>
        <div className="flex items-center gap-2">
          <span dir="ltr" className="max-w-50 truncate text-sm">
            {props.data.id}
          </span>
          <button
            className="cursor-pointer hover:bg-background-hover p-2 rounded-full"
            type="button"
            onClick={copyIdFeature}
            title="کپی شناسه"
          >
            <Copy size={20} />
          </button>
        </div>
      </div>
      <div className="w-full">
        <OverViewInfoCard {...props} />
      </div>
      {permissions.update && (
        <Dialog
          open={isEditDialogOpen}
          onOpenChange={closeEditDialog}
          title={
            props.level === 'parcel' && editStep === 1
              ? 'مالکان قطعه'
              : props.level === 'parcel'
                ? 'مشخصات قطعه'
                : `ویرایش ${levelFeature}`
          }
          description={
            props.level === 'parcel' && editStep === 1
              ? 'مالکان و درصد سهم هرکدام را مشخص کنید.'
              : `ویرایش اطلاعات ${levelFeature} ${props.data.name}`
          }
          className={props.level === 'parcel' ? 'sm:max-w-3xl' : ''}
        >
          {props.level === 'region' ? (
            <RegionsUpdateForm
              key={props.data.id}
              region={props.data}
              onUpdate={handleUpdateRegion}
              isOpen={isEditDialogOpen}
            />
          ) : props.level === 'block' ? (
            <BlocksUpdateForm
              key={props.data.id}
              block={props.data}
              onUpdate={handleUpdateBlock}
              isOpen={isEditDialogOpen}
            />
          ) : (
            <ParcelsUpdateForm
              key={props.data.id}
              parcel={props.data}
              onUpdate={handleUpdateParcel}
              onStepChange={setEditStep}
              isOpen={isEditDialogOpen}
              isSubmitting={updateParcelMutation.isPending}
            />
          )}
        </Dialog>
      )}
      {permissions.delete && (
        <DialogPopup
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
          title={`حذف ${levelFeature}`}
          description={`آیا از حذف ${levelFeature} «${props.data.name}» اطمینان دارید؟`}
          confirmText={`حذف ${levelFeature}`}
          isLoading={
            deleteRegionMutation.isPending ||
            deleteBlockMutation.isPending ||
            deleteParcelMutation.isPending
          }
          onConfirm={handleConfirmDelete}
        />
      )}
    </motion.div>
  );
}
