'use client'

import { useState } from 'react';
import { Dialog } from '../../Dialog';
import { toast } from 'react-toastify';
import { api } from '@/app/_lib/api.client';
import { useQueryClient } from '@tanstack/react-query';
import { useCreateOwnerMutation } from '@/app/features/owners/mutation';
import { CreateOwnerDto } from '@zaminnegar/api-client';
import { OwnerParcelShare } from './owners-forms/OwnerParcelsStep';
import { fromSafePromise } from 'neverthrow';
import OwnersCreateForm from './owners-forms/OwnersCreateForm';
import { Plus } from 'lucide-react';

export default function OwnerCreateDialog() {
  const [formKey, setFormKey] = useState(0);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [createStep, setCreateStep] = useState<0 | 1>(0);
  const queryClient = useQueryClient();
  const createOwnerMutation = useCreateOwnerMutation();
  const ownersQuery = api.get('/owners').queryOptions;

  const handleCreateOwner = async (
    value: CreateOwnerDto,
    shares: OwnerParcelShare[],
  ) => {
    const result = await fromSafePromise(
      createOwnerMutation.mutateAsync(value),
    );

    if (result.isErr()) {
      console.error('خطا در ایجاد مالک:', result.error);
      toast.error('ایجاد مالک با خطا مواجه شد');
      throw result.error;
    }

    if (!result.value?.success) {
      toast.error(result.value?.message ?? 'ایجاد مالک با خطا مواجه شد');
      return;
    }

    try {
      const {data} = result.value;
      if (!data) {
        throw new Error('شناسه مالک ایجادشده از سرور دریافت نشد.');
      }

      for (const share of shares) {
        await api.client.post('/parcels/{id}/owners', {
          path: { id: share.parcelId },
          body: { ownerId: data.id, sharePct: share.sharePct },
        });
      }
    } catch (error) {
      console.error('خطا در ثبت سهم قطعه‌های مالک:', error);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ownersQuery.queryKey,
          refetchType: 'all',
        }),
        queryClient.invalidateQueries({
          queryKey: api.get('/parcels').queryOptions.queryKey,
        }),
      ]);
      setIsCreateDialogOpen(false);
      setCreateStep(0);
      toast.error(
        `مالک ایجاد شد، اما ثبت سهم قطعه‌ها کامل نشد${
          error instanceof Error ? `: ${error.message}` : '.'
        }`,
      );
      return;
    }

    await queryClient.invalidateQueries({
      queryKey: ownersQuery.queryKey,
      refetchType: 'all',
    });
    await queryClient.invalidateQueries({
      queryKey: api.get('/parcels').queryOptions.queryKey,
    });
    setFormKey((previous) => previous + 1);
    setIsCreateDialogOpen(false);
    setCreateStep(0);
    toast.success('مالک با موفقیت ایجاد شد');
  };

  return (
    <>
      <button
        type="button"
        title="افزودن مالک"
        onClick={() => {
          setCreateStep(0);
          setIsCreateDialogOpen(true);
        }}
        className="neu neu-interactive neu-light-top neu-depth-sm not-dark:neu-shadow-dark-lime-200 dark:neu-shadow-light-lime-600 p-4 rounded-full neu-surface-action-primary fixed left-4 bottom-15"
      >
        <Plus className="text-black-fixed" />
      </button>

      <Dialog
        open={isCreateDialogOpen}
        onOpenChange={(open) => {
          setIsCreateDialogOpen(open);
          if (!open) {
            setCreateStep(0);
            setFormKey((previous) => previous + 1);
          }
        }}
        title={createStep === 0 ? 'اطلاعات مالک' : 'قطعه‌های مالک'}
        description={
          createStep === 0
            ? 'اطلاعات مالک جدید را وارد کنید'
            : 'اختصاص قطعه اختیاری است؛ قطعه‌ها و درصد سهم مالک را مشخص کنید.'
        }
        className="sm:max-w-3xl"
      >
        <OwnersCreateForm
          key={formKey}
          isSubmitting={createOwnerMutation.isPending}
          onStepChange={setCreateStep}
          onCreate={handleCreateOwner}
        />
      </Dialog>
    </>
  );
}
