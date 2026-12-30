'use client';
import { api } from '@/app/_lib/api.client';
import { useDeleteParcelMutation } from '@/app/features/parcels/mutation';
import { useQueryClient } from '@tanstack/react-query';
import { ParcelDetailResponseDto } from '@zaminnegar/api-client';
import { fromPromise } from 'neverthrow';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'react-toastify';
import DeleteFeatureBox from '../feature-details/DeleteFeatureBox';

export function DeleteParcelBox({parcel}: {parcel: ParcelDetailResponseDto}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const queryClient = useQueryClient();
  const deleteParcelMutation = useDeleteParcelMutation();

  const handleDeleteParcel = async () => {
    const op = await fromPromise(
      new Promise<void>(async (res) => {
        await deleteParcelMutation.mutateAsync(parcel.id);
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: api.get('/parcels').queryOptions.queryKey,
            refetchType: 'all',
          }),
          queryClient.invalidateQueries({
            queryKey: ['map-editor', 'features'],
            refetchType: 'all',
          }),
          queryClient.invalidateQueries({
            queryKey: api.get('/owners').queryOptions.queryKey,
            refetchType: 'all',
          }),
        ]);
        res();
      }),
      () => {},
    );
    if (op.isOk()) {
      toast.success('قطعه با موفقیت حذف شد');
      router.push('/dashboard/parcels');
      setIsOpen(false);
    }
    if (op.isErr()) {
      toast.error('حذف قطعه با خطا مواجه شد');
    }
  };
  return (
    <DeleteFeatureBox
      id={parcel.id}
      handleDelete={handleDeleteParcel}
      title="حذف قطعه"
      name={parcel.name}
      open={isOpen}
      description="با حذف این قطعه، اطلاعات آن از پروژه حذف خواهد شد."
      confirmText="حذف قطعه"
      onOpenChange={setIsOpen}
    />
  );
}
