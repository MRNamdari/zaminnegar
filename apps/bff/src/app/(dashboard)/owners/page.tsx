'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import type { CreateOwnerDto } from '@zaminnegar/api-client';
import { Dialog } from '@/app/_components/Dialog';
import OwnersTable from '@/app/_components/dashboard/owners/OwnersTable';
import OwnersCreateForm from '@/app/_components/dashboard/owners/owners-forms/OwnersCreateForm';
import { useCreateOwnerMutation } from '@/app/features/owners/mutation';
import { api } from '@/app/_lib/api.client';
import { fromSafePromise } from 'neverthrow';
import type { OwnerParcelShare } from '@/app/_components/dashboard/owners/owners-forms/OwnerParcelsStep';

export default function Page() {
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
      if (!result.value.data?.id && shares.length > 0) {
        throw new Error('شناسه مالک ایجادشده از سرور دریافت نشد.');
      }

      for (const share of shares) {
        await api.client.post('/parcels/{id}/owners', {
          path: { id: share.parcelId },
          body: { ownerId: result.value.data.id, sharePct: share.sharePct },
        });
      }
    } catch (error) {
      console.error('خطا در ثبت سهم قطعه‌های مالک:', error);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ownersQuery.queryKey }),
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
    <div className="p-4 space-y-4 pb-20">
      <OwnersTable />

      <button
        type="button"
        title="افزودن مالک"
        onClick={() => {
          setCreateStep(0);
          setIsCreateDialogOpen(true);
        }}
        className="cursor-pointer p-4 rounded-full bg-action-primary fixed left-4 bottom-15 shadow-lg shadow-action-primary-hover/20"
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
    </div>
  );
}