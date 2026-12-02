'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { useDeleteBlockMutation } from '@/app/features/blocks/mutation';
import { useDeleteRegionMutation } from '@/app/features/regions/mutation';
import { api } from '@/app/_lib/api.client';
import DialogPopup from '@/app/_components/DeletePopup';

const BLOCK_HAS_PARCELS_MESSAGE =
  'این بلوک هنوز شامل قطعه است و حذف نمی‌شود.';
const REGION_HAS_CHILDREN_MESSAGE =
  'این منطقه هنوز شامل بلوک یا قطعه است و حذف نمی‌شود.';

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

export default function DeleteFeatureBox({
  id,
  name,
  description,
  level,
  hasParcels,
  hasBlocks,
}: DeleteBlockBoxProps | DeleteRegionBoxProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const deleteBlockMutation = useDeleteBlockMutation();
  const deleteRegionMutation = useDeleteRegionMutation();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const featureName = level === 'region' ? 'منطقه' : 'بلوک';
  const hasChildren =
    hasParcels || (level === 'region' && hasBlocks === true);
  const childrenErrorMessage =
    level === 'region'
      ? REGION_HAS_CHILDREN_MESSAGE
      : BLOCK_HAS_PARCELS_MESSAGE;

  const handleDeleteClick = () => {
    if (hasChildren) {
      toast.error(childrenErrorMessage);
      return;
    }

    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (hasChildren) {
      toast.error(childrenErrorMessage);
      return;
    }

    const result =
      level === 'region'
        ? await deleteRegionMutation.mutateAsync(id)
        : await deleteBlockMutation.mutateAsync(id);
    if (!result.success) {
      toast.error(result.message);
      throw new Error(result.message);
    }

    await queryClient.invalidateQueries();

    toast.success(`${featureName} با موفقیت حذف شد`);
    router.replace(level === 'region' ? '/regions' : '/blocks');
  };

  return (
    <>
      <div
        dir="rtl"
        className="bg-background p-5 rounded-xl flex justify-between items-center"
      >
        <div className="flex flex-col h-full justify-between gap-4 text-md font-normal">
          <h3>حذف {featureName}</h3>
          <p>{description}</p>
        </div>
        <button
          type="button"
          onClick={handleDeleteClick}
          className="rounded-xl p-4 px-5 text-action-error bg-action-error/10 dark:bg-action-error/70 dark:text-current dark:hover:bg-action-error-hover hover:bg-action-error/20 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer"
        >
          <Trash2 size={18} />
          <span className="font-normal">حذف {featureName}</span>
        </button>
      </div>
      <DialogPopup
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title={`حذف ${featureName}`}
        description={`آیا از حذف ${featureName} «${name}» اطمینان دارید؟`}
        confirmText={`حذف ${featureName}`}
        isLoading={
          deleteBlockMutation.isPending || deleteRegionMutation.isPending
        }
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
