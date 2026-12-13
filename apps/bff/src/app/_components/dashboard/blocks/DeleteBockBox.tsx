'use client';
import { api } from '@/app/_lib/api.client';
import { useQueryClient } from '@tanstack/react-query';
import { BlockDetailResponseDto } from '@zaminnegar/api-client';
import { fromPromise } from 'neverthrow';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'react-toastify';
import DeleteFeatureBox from '../feature-details/DeleteFeatureBox';
import { useDeleteBlockMutation } from '@/app/features/blocks/mutation';

export function DeleteBlockBox({blocks}: {blocks: BlockDetailResponseDto}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const queryClient = useQueryClient();
  const deleteBlockMutation = useDeleteBlockMutation();

  const handleDeleteBlock = async () => {
    const op = await fromPromise(
      new Promise<void>(async (res) => {
        await deleteBlockMutation.mutateAsync(blocks.id);
        await queryClient.invalidateQueries({
          queryKey: api.get('/blocks').queryOptions.queryKey,
        });
        res();
      }),
      () => {},
    );
    if (op.isOk()) {
      toast.success('بلوک با موفقیت حذف شد');
      router.push('/dashboard/blocks');
      setIsOpen(false);
    }
    if (op.isErr()) {
      toast.error('حذف بلوک با خطا مواجه شد');
    }
  };
  return (
    <DeleteFeatureBox
      id={blocks.id}
      handleDelete={handleDeleteBlock}
      title="حذف بلوک"
      name={blocks.name} 
      open={isOpen}
      description={blocks.description}
      confirmText="حذف بلوک"
      onOpenChange={setIsOpen}
    />
  );
}
