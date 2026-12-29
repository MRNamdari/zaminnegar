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

type BlockUpdateFormValues = {
  name: string;
  description: string;
  status: BlockResponseDto['status'];
  manualAreaM2: number | '';
};

export default function BlocksUpdateForm({
  block,
  isOpen,
  onUpdate,
}: BlocksUpdateFormProps) {
  const formId = useDialogFormId();
  const defaultValues: BlockUpdateFormValues = {
    name: block?.name ?? '',
    description: block?.description ?? '',
    status: block?.status ?? 'active',
    manualAreaM2: block?.boundary?.manualAreaM2 ?? '',
  };
  const form = useAppForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      await onUpdate({
        ...value,
        manualAreaM2:
          typeof value.manualAreaM2 === 'number'
            ? value.manualAreaM2
            : block?.boundary?.manualAreaM2 != null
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
      name: block?.name ?? '',
      description: block?.description ?? '',
      status: block?.status ?? 'active',
      manualAreaM2: block?.boundary?.manualAreaM2 ?? '',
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
