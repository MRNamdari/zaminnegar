'use client';

import type {
  RegionResponseDto,
  UpdateRegionDto as UpdateRegionValues,
} from '@zaminnegar/api-client';
import { useEffect } from 'react';
import { useAppForm } from '@/app/_components/form/hooks/form';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';

interface RegionsUpdateFormProps {
  region?: RegionResponseDto;
  isOpen: boolean;
  onUpdate: (value: UpdateRegionValues) => void | Promise<void>;
}

export default function RegionsUpdateForm({
  region,
  isOpen,
  onUpdate,
}: RegionsUpdateFormProps) {
  const formId = useDialogFormId();
  const form = useAppForm({
    defaultValues: {
      name: region?.name ?? '',
      description: region?.description ?? '',
      status: region?.status ?? 'active',
    },
    onSubmit: async ({ value }) => {
      await onUpdate(value);
    },
  });

  useEffect(() => {
    if (!isOpen) {
      form.reset({
        name: '',
        description: '',
        status: 'active',
      });
      return;
    }

    form.reset({
      name: region?.name ?? '',
      description: region?.description ?? '',
      status: region?.status ?? 'active',
    });
  }, [form, isOpen, region]);

  return (
    <form
      id={formId}
      dir="rtl"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      className="space-y-5"
    >
      <form.AppField name="name">
        {(field) => (
          <field.TextField
            label="نام منطقه"
            placeholder="نام منطقه را وارد کنید"
          />
        )}
      </form.AppField>

      <form.AppField name="description">
        {(field) => (
          <field.TextareaField
            label="توضیحات منطقه"
            placeholder="توضیحات منطقه را وارد کنید"
          />
        )}
      </form.AppField>

      <form.AppField name="status">
        {(field) => (
          <field.SelectField
            label="وضعیت منطقه"
            required
            options={[
              { label: 'فعال', value: 'active' },
              { label: 'غیرفعال', value: 'inactive' },
            ]}
          />
        )}
      </form.AppField>

      <DialogFooter>
        <form.AppForm>
          <form.SubmitButton label="ذخیره تغییرات" />
        </form.AppForm>
      </DialogFooter>
    </form>
  );
}
