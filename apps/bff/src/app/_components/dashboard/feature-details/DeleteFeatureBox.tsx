'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { useDeleteBlockMutation } from '@/app/features/blocks/mutation';
import { api } from '@/app/_lib/api.client';
import DialogPopup from '@/app/_components/DeletePopup';

const BLOCK_HAS_PARCELS_MESSAGE =
  'این بلوک هنوز شامل قطعه است و حذف نمی‌شود.';

interface DeleteFeatureBoxProps {
  id: string;
  name: string;
  description: string;
  hasParcels: boolean;
}

export default function DeleteFeatureBox({
  id,
  name,
  description,
  hasParcels,
}: DeleteFeatureBoxProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const deleteBlockMutation = useDeleteBlockMutation();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const handleDeleteClick = () => {
    if (hasParcels) {
      toast.error(BLOCK_HAS_PARCELS_MESSAGE);
      return;
    }

    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (hasParcels) {
      toast.error(BLOCK_HAS_PARCELS_MESSAGE);
      return;
    }

    const result = await deleteBlockMutation.mutateAsync(id);
    if (!result.success) {
      toast.error(result.message);
      throw new Error(result.message);
    }

    await queryClient.invalidateQueries();

    toast.success('بلوک با موفقیت حذف شد');
    router.replace('/blocks');
  };

  return (
    <>
      <div
        dir="rtl"
        className="bg-background p-5 rounded-xl flex justify-between items-center"
      >
        <div className="flex flex-col h-full justify-between gap-4 text-md font-normal">
          <h3>حذف بلوک</h3>
          <p>{description}</p>
        </div>
        <button
          type="button"
          onClick={handleDeleteClick}
          className="rounded-xl p-4 px-5 text-action-error bg-action-error/10 dark:bg-action-error/70 dark:text-current dark:hover:bg-action-error-hover hover:bg-action-error/20 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer"
        >
          <Trash2 size={18} />
          <span className="font-normal">حذف بلوک</span>
        </button>
      </div>
      <DialogPopup
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="حذف بلوک"
        description={`آیا از حذف بلوک «${name}» اطمینان دارید؟`}
        confirmText="حذف بلوک"
        isLoading={deleteBlockMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
