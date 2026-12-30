'use client';
import { api } from '@/app/_lib/api.client';
import { useQueryClient } from '@tanstack/react-query';
import { OwnerResponseDto } from '@zaminnegar/api-client';
import { fromPromise } from 'neverthrow';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'react-toastify';
import DeleteFeatureBox from '../feature-details/DeleteFeatureBox';
import { useDeleteOwnerMutation } from '@/app/features/owners/mutation';

export function DeleteOwnerBox({owner}: {owner: OwnerResponseDto}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const queryClient = useQueryClient();
  const deleteOwnerMutation = useDeleteOwnerMutation();

  const handleDeleteOwner = async () => {
    const op = await fromPromise(
      new Promise<void>(async (res) => {
        await deleteOwnerMutation.mutateAsync(owner.id);
        await queryClient.invalidateQueries({
          queryKey: api.get('/owners').queryOptions.queryKey,
          refetchType: 'all',
        });
        res();
      }),
      () => {},
    );
    if (op.isOk()) {
      toast.success('مالک با موفقیت حذف شد');
      router.push('/dashboard/owners');
      setIsOpen(false);
    }
    if (op.isErr()) {
      toast.error('حذف مالک با خطا مواجه شد');
    }
  };
  return (
    <DeleteFeatureBox
      id={owner.id}
      handleDelete={handleDeleteOwner}
      title="حذف مالک"
      name={owner.name}
      open={isOpen}
      description="با حذف این مالک، اطلاعات آن از پروژه حذف خواهد شد."
      confirmText="حذف مالک"
      onOpenChange={setIsOpen}
    />
  );
}
