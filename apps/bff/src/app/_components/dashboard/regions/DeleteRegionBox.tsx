'use client';
import { api } from '@/app/_lib/api.client';
import { useQueryClient } from '@tanstack/react-query';
import { RegionDetailResponseDto } from '@zaminnegar/api-client';
import { fromPromise } from 'neverthrow';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'react-toastify';
import DeleteFeatureBox from '../feature-details/DeleteFeatureBox';
import { useDeleteRegionMutation } from '@/app/features/regions/mutation';

export function DeleteRegionBox({region}: {region: RegionDetailResponseDto}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const queryClient = useQueryClient();
  const deleteRegionMutation = useDeleteRegionMutation();

  const handleDeleteRegion = async () => {
    const op = await fromPromise(
      new Promise<void>(async (res) => {
        await deleteRegionMutation.mutateAsync(region.id);
        await queryClient.invalidateQueries({
          queryKey: api.get('/regions').queryOptions.queryKey,
        });
        res();
      }),
      () => {},
    );
    if (op.isOk()) {
      toast.success('منطقه با موفقیت حذف شد');
      router.push('/regions');
      setIsOpen(false);
    }
    if (op.isErr()) {
      toast.error('حذف منطقه با خطا مواجه شد');
    }
  };
  return (
    <DeleteFeatureBox
      id={region.id}
      handleDelete={handleDeleteRegion}
      title="حذف منطقه"
      name={region.name}
      open={isOpen}
      description="با حذف این منطقه، اطلاعات آن از پروژه حذف خواهد شد."
      confirmText="حذف منطقه"
      onOpenChange={setIsOpen}
    />
  );
}
