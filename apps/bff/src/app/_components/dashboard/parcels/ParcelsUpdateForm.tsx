'use client';

import type {
  ParcelResponseDto,
  UpdateParcelDto as UpdateParcelValues,
} from '@zaminnegar/api-client';
import { useEffect } from 'react';
import { useAppForm } from '@/app/_components/form/hooks/form';

interface ParcelsUpdateFormProps {
  parcel?: ParcelResponseDto;
  isOpen: boolean;
  onUpdate: (value: UpdateParcelValues) => void | Promise<void>;
}

export default function ParcelsUpdateForm({
  parcel,
  isOpen,
  onUpdate,
}: ParcelsUpdateFormProps) {
  const form = useAppForm({
    defaultValues: {
      name: parcel?.name ?? '',
      status: parcel?.status ?? 'active',
    },
    onSubmit: async ({ value }) => {
      await onUpdate(value);
    },
  });

  useEffect(() => {
    if (!isOpen) {
      form.reset({
        name: '',
        status: 'active',
      });
      return;
    }

    form.reset({
      name: parcel?.name ?? '',
      status: parcel?.status ?? 'active',
    });
  }, [form, isOpen, parcel]);

  return (
    <form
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
            label="نام قطعه"
            placeholder="نام قطعه را وارد کنید"
          />
        )}
      </form.AppField>

      <form.AppField name="status">
        {(field) => (
          <field.SelectField
            label="وضعیت قطعه"
            required
            options={[
              { label: 'فعال', value: 'active' },
              { label: 'غیرفعال', value: 'inactive' },
            ]}
          />
        )}
      </form.AppField>

      <form.AppForm>
        <form.SubmitButton label="ذخیره تغییرات" />
      </form.AppForm>
    </form>
  );
}
