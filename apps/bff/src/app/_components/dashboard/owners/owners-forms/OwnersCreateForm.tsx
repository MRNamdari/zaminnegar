'use client';

import { CreateOwnerDto } from '@zaminnegar/api-client';
import type { z } from 'zod';
import { useAppForm } from '@/app/_components/form/hooks/form';

interface OwnersCreateFormProps {
  onCreate: (value: z.output<typeof CreateOwnerDto>) => void | Promise<void>;
}

export default function OwnersCreateForm({ onCreate }: OwnersCreateFormProps) {
  const defaultValues: z.input<typeof CreateOwnerDto> = {
    name: '',
    nationalId: '',
    phone: '',
    email: '',
    notes: '',
    status: 'pending',
  };

  const form = useAppForm({
    defaultValues,
    validators: {
      onSubmit: CreateOwnerDto,
    },
    onSubmit: async ({ value }) => {
      const owner = CreateOwnerDto.parse({
        ...value,
        phone: value.phone || null,
        email: value.email || null,
        notes: value.notes || null,
      });
      await onCreate(owner);
    },
  });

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
      <form.AppField
        name="name"
        validators={{
          onBlur: ({ value }) =>
            value.trim() ? undefined : 'نام مالک را وارد کنید',
        }}
      >
        {(field) => (
          <field.TextField
            label="نام مالک"
            placeholder="نام مالک را وارد کنید"
            required
          />
        )}
      </form.AppField>

      <form.AppField
        name="nationalId"
        validators={{
          onBlur: ({ value }) =>
            value.trim() ? undefined : 'شناسه ملی را وارد کنید',
        }}
      >
        {(field) => (
          <field.TextField
            label="شناسه ملی"
            placeholder="شناسه ملی را وارد کنید"
            required
          />
        )}
      </form.AppField>

      <form.AppField name="phone">
        {(field) => (
          <field.TextField
            label="شماره تلفن"
            placeholder="شماره تلفن مالک را وارد کنید"
            type="tel"
          />
        )}
      </form.AppField>

      <form.AppField name="email">
        {(field) => (
          <field.TextField
            label="ایمیل"
            placeholder="ایمیل مالک را وارد کنید"
            type="email"
          />
        )}
      </form.AppField>

      <form.AppField name="notes">
        {(field) => (
          <field.TextareaField
            label="یادداشت"
            placeholder="یادداشت اختیاری"
          />
        )}
      </form.AppField>

      <form.AppField name="status">
        {(field) => (
          <field.SelectField
            label="وضعیت مالک"
            required
            options={[
              { label: 'در انتظار تأیید', value: 'pending' },
              { label: 'فعال', value: 'active' },
              { label: 'غیرفعال', value: 'inactive' },
            ]}
          />
        )}
      </form.AppField>

      <form.AppForm>
        <form.SubmitButton label="ایجاد مالک" />
      </form.AppForm>
    </form>
  );
}
