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

export default function Page() {
  const [formKey, setFormKey] = useState(0);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const createOwnerMutation = useCreateOwnerMutation();
  const ownersQuery = api.get('/owners').queryOptions;

  const handleCreateOwner = async (value: CreateOwnerDto) => {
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

    await queryClient.invalidateQueries({
      queryKey: ownersQuery.queryKey,
    });
    setFormKey((previous) => previous + 1);
    setIsCreateDialogOpen(false);
    toast.success('مالک با موفقیت ایجاد شد');
  };

  return (
    <div className="p-4 space-y-4 pb-20">
      <OwnersTable />

      <button
        type="button"
        title="افزودن مالک"
        onClick={() => setIsCreateDialogOpen(true)}
        className="cursor-pointer p-4 rounded-full bg-action-primary fixed left-4 bottom-15 shadow-lg shadow-action-primary-hover/20"
      >
        <Plus className="text-black-fixed" />
      </button>

      <Dialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        title="افزودن مالک جدید"
        description="اطلاعات مالک جدید را وارد کنید"
      >
        <OwnersCreateForm
          key={formKey}
          onCreate={handleCreateOwner}
        />
      </Dialog>
    </div>
  );
}