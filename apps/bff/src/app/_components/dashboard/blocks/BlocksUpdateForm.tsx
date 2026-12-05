'use client';

import type {
  BlockResponseDto,
  UpdateBlockDto as UpdateBlockValues,
} from '@zaminnegar/api-client';
import { useEffect } from 'react';
import { useAppForm } from '@/app/_components/form/hooks/form';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';

interface BlocksUpdateFormProps {
  block?: BlockResponseDto;
  isOpen: boolean;
  onUpdate: (value: UpdateBlockValues) => void | Promise<void>;
}

export default function BlocksUpdateForm({
  block,
  isOpen,
  onUpdate,
}: BlocksUpdateFormProps) {
  const formId = useDialogFormId();
  const form = useAppForm({
    defaultValues: {
      name: block?.name ?? '',
      description: block?.description ?? '',
      status: block?.status ?? 'active',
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
      name: block?.name ?? '',
      description: block?.description ?? '',
      status: block?.status ?? 'active',
    });
  }, [form, isOpen, block]);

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
            label="نام بلوک"
            placeholder="نام بلوک را وارد کنید"
          />
        )}
      </form.AppField>

      <form.AppField name="description">
        {(field) => (
          <field.TextareaField
            label="توضیحات بلوک"
            placeholder="توضیحات بلوک را وارد کنید"
          />
        )}
      </form.AppField>

      <form.AppField name="status">
        {(field) => (
          <field.SelectField
            label="وضعیت بلوک"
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
