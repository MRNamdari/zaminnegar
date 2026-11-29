'use client';

import { useAppForm } from '@/app/_components/form/hooks/form';
import { useEffect } from 'react';

import type {
  OwnerResponseDto,
  UpdateOwnerDto as UpdateOwnerValues,
} from '@zaminnegar/api-client';

interface OwnersUpdateFormProps {
  owner?: OwnerResponseDto;
  isOpen: boolean;
  onUpdate: (value: UpdateOwnerValues) => void | Promise<void>;
}

export default function OwnersUpdateForm({
  owner,
  onUpdate,
  isOpen,
}: OwnersUpdateFormProps) {
  const defaultValues: UpdateOwnerValues = {
    name: owner?.name ?? '',
    phone: owner?.phone ?? '',
  };

  const form = useAppForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      await onUpdate(value);
    },
  });

  // Reset Form Values
  useEffect(() => {
    if (!isOpen) {
      form.reset({
        name: '',
        phone: '',
      });

      return;
    }

    form.reset({
      name: owner?.name ?? '',
      phone: owner?.phone ?? '',
    });
  }, [isOpen, owner]);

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
      <div className="flex items-center gap-2">
        <form.AppField name="name">
          {(field) => (
            <field.TextField
              label="نام مالک"
              placeholder="نام مالک را وارد کنید"
            />
          )}
        </form.AppField>

        <form.AppField name="phone">
          {(field) => (
            <field.TextField
              label="شماره تلفن مالک"
              placeholder="شماره تلفن مالک را وارد کنید"
            />
          )}
        </form.AppField>
      </div>

      <form.AppForm>
        <form.SubmitButton label="ذخیره تغییرات" />
      </form.AppForm>
    </form>
  );
}
