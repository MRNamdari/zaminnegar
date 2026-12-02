'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { useDeleteBlockMutation } from '@/app/features/blocks/mutation';
import { useDeleteOwnerMutation } from '@/app/features/owners/mutation';
import { useDeleteParcelMutation } from '@/app/features/parcels/mutation';
import { useDeleteRegionMutation } from '@/app/features/regions/mutation';
import DialogPopup from '@/app/_components/DeletePopup';

const BLOCK_HAS_PARCELS_MESSAGE =
  'این بلوک هنوز شامل قطعه است و حذف نمی‌شود.';
const REGION_HAS_CHILDREN_MESSAGE =
  'این منطقه هنوز شامل بلوک یا قطعه است و حذف نمی‌شود.';

const FEATURE_DELETE_CONFIG = {
  block: {
    name: 'بلوک',
    route: '/blocks',
    childrenErrorMessage: BLOCK_HAS_PARCELS_MESSAGE,
  },
  region: {
    name: 'منطقه',
    route: '/regions',
    childrenErrorMessage: REGION_HAS_CHILDREN_MESSAGE,
  },
  parcel: {
    name: 'قطعه',
    route: '/parcels',
    childrenErrorMessage: null,
  },
  owner: {
    name: 'مالک',
    route: '/owners',
    childrenErrorMessage: null,
  },
} as const;

interface DeleteBlockBoxProps {
  id: string;
  name: string;
  description: string;
  level: 'block';
  hasParcels: boolean;
  hasBlocks?: never;
}

interface DeleteRegionBoxProps {
  id: string;
  name: string;
  description: string;
  level: 'region';
  hasBlocks: boolean;
  hasParcels: boolean;
}

interface DeleteParcelBoxProps {
  id: string;
  name: string;
  description: string;
  level: 'parcel';
  hasBlocks?: never;
  hasParcels?: never;
}

interface DeleteOwnerBoxProps {
  id: string;
  name: string;
  description: string;
  level: 'owner';
  hasBlocks?: never;
  hasParcels?: never;
}

export default function DeleteFeatureBox({
  id,
  name,
  description,
  level,
  hasParcels,
  hasBlocks,
}: DeleteBlockBoxProps | DeleteRegionBoxProps | DeleteParcelBoxProps | DeleteOwnerBoxProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const deleteBlockMutation = useDeleteBlockMutation();
  const deleteOwnerMutation = useDeleteOwnerMutation();
  const deleteParcelMutation = useDeleteParcelMutation();
  const deleteRegionMutation = useDeleteRegionMutation();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const featureConfig = FEATURE_DELETE_CONFIG[level];
  const hasChildren =
    level === 'region'
      ? hasBlocks === true || hasParcels
      : level === 'block'
        ? hasParcels
        : false;

  const notifyIfHasChildren = () => {
    if (!hasChildren) return false;
    if (!featureConfig.childrenErrorMessage) {
      throw new Error(`Missing dependency error message for ${level}`);
    }

    toast.error(featureConfig.childrenErrorMessage);
    return true;
  };

  const handleDeleteClick = () => {
    if (notifyIfHasChildren()) return;
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (notifyIfHasChildren()) return;

    const result =
      level === 'region'
        ? await deleteRegionMutation.mutateAsync(id)
        : level === 'block'
          ? await deleteBlockMutation.mutateAsync(id)
          : level === 'parcel'
            ? await deleteParcelMutation.mutateAsync(id)
            : await deleteOwnerMutation.mutateAsync(id);
    if (!result.success) {
      toast.error(result.message);
      throw new Error(result.message);
    }

    await queryClient.invalidateQueries();

    toast.success(`${featureConfig.name} با موفقیت حذف شد`);
    router.replace(featureConfig.route);
  };

  return (
    <>
      <div
        dir="rtl"
        className="bg-background p-5 rounded-xl flex justify-between items-center"
      >
        <div className="flex flex-col h-full justify-between gap-4 text-md font-normal">
          <h3>حذف {featureConfig.name}</h3>
          <p>{description}</p>
        </div>
        <button
          type="button"
          onClick={handleDeleteClick}
          className="rounded-xl p-4 px-5 text-action-error bg-action-error/10 dark:bg-action-error/70 dark:text-current dark:hover:bg-action-error-hover hover:bg-action-error/20 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer"
        >
          <Trash2 size={18} />
          <span className="font-normal">حذف {featureConfig.name}</span>
        </button>
      </div>
      <DialogPopup
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title={`حذف ${featureConfig.name}`}
        description={`آیا از حذف ${featureConfig.name} «${name}» اطمینان دارید؟`}
        confirmText={`حذف ${featureConfig.name}`}
        isLoading={
          level === 'region'
            ? deleteRegionMutation.isPending
            : level === 'block'
              ? deleteBlockMutation.isPending
              : level === 'parcel'
                ? deleteParcelMutation.isPending
                : deleteOwnerMutation.isPending
        }
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
