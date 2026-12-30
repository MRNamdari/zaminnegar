'use client';
import { useState } from 'react';
import DeleteFeatureBox from '../feature-details/DeleteFeatureBox';
import { useQueryClient } from '@tanstack/react-query';
import { useDeleteBlockMutation } from '@/app/features/blocks/mutation';
import { api } from '@/app/_lib/api.client';
import { toast } from 'react-toastify';
import { BlockDetailResponseDto } from '@zaminnegar/api-client';
import { useRouter } from 'next/navigation';
import { fromPromise } from 'neverthrow';

export function DeleteBlockBox({ block }: { block: BlockDetailResponseDto }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const queryClient = useQueryClient();
  const deleteBlockMutation = useDeleteBlockMutation();

  const handleDeleteBlock = async () => {
    const op = await fromPromise(
      new Promise<void>(async (res) => {
        await deleteBlockMutation.mutateAsync(block.id);
        await queryClient.invalidateQueries({
          queryKey: api.get('/blocks').queryOptions.queryKey,
        });
        res();
      }),
      () => {},
    );
    if (op.isOk()) {
      toast.success('بلوک با موفقیت حذف شد.');
      router.push('/dashboard/blocks');
      setIsOpen(false);
    }
    if (op.isErr()) {
      toast.error('حذف بلوک با خطا مواجه شد.');
    }
  };

  const handleOpenChange = (open: boolean) => {
    if( open && (block.parcels.length > 0)) {
      toast.error('برای حذف بلوک ابتدا قطعه های وابسته را حذف کنید.')
    }
  }

  return (
    <DeleteFeatureBox
      id={block.id}
      handleDelete={handleDeleteBlock}
      title="حذف بلوک"
      name={block.name}
      open={isOpen}
      description="با حذف این بلوک، اطلاعات آن از پروژه حذف خواهد شد."
      confirmText="حذف بلوک"
      onOpenChange={handleOpenChange}
    />
  );
}
