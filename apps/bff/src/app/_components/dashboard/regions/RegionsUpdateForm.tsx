'use client';

import type {
  BoundaryResponseDto,
  RegionResponseDto,
  UpdateRegionDto as UpdateRegionValues,
} from '@zaminnegar/api-client';
import { useEffect } from 'react';
import { useAppForm } from '@/app/_components/form/hooks/form';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';

interface RegionsUpdateFormProps {
  region?: RegionResponseDto & { boundary?: BoundaryResponseDto };
  isOpen: boolean;
  onUpdate: (value: UpdateRegionValues) => void | Promise<void>;
}

type RegionUpdateFormValues = {
  name: string;
  description: string;
  status: RegionResponseDto['status'];
  manualAreaM2: number | '';
};

export default function RegionsUpdateForm({
  region,
  isOpen,
  onUpdate,
}: RegionsUpdateFormProps) {
  const formId = useDialogFormId();
  const defaultValues: RegionUpdateFormValues = {
    name: region?.name ?? '',
    description: region?.description ?? '',
    status: region?.status ?? 'active',
    manualAreaM2: region?.boundary?.manualAreaM2 ?? '',
  };
  const form = useAppForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      await onUpdate({
        ...value,
        manualAreaM2:
          typeof value.manualAreaM2 === 'number'
            ? value.manualAreaM2
            : region?.boundary?.manualAreaM2 != null
              ? null
              : undefined,
      });
    },
  });

  useEffect(() => {
    if (!isOpen) {
      form.reset({
        name: '',
        description: '',
        status: 'active',
        manualAreaM2: '',
      });
      return;
    }

    form.reset({
      name: region?.name ?? '',
      description: region?.description ?? '',
      status: region?.status ?? 'active',
      manualAreaM2: region?.boundary?.manualAreaM2 ?? '',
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

      <form.AppField name="manualAreaM2">
        {(field) => (
          <field.NumberField
            label="مساحت دستی (متر مربع)"
            placeholder="اختیاری"
            min={0}
            step={0.01}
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
