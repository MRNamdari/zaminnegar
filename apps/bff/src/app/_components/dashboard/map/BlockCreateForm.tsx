'use client';

import { CreateBlockDto } from '@zaminnegar/api-client';
import { z } from 'zod';
import { useAppForm } from '../../form/hooks/form';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';
import type { FeatureCreateFormProps } from './feature-create-form.types';

type BlockCreateFormValues = Omit<
  z.input<typeof CreateBlockDto>,
  'manualAreaM2'
> & {
  manualAreaM2: number | '';
};

const blockCreateFormSchema = CreateBlockDto.extend({
  manualAreaM2: z
    .union([z.number().nonnegative(), z.literal('')]),
});

export function BlockCreateForm({
  draft,
  values,
  onSubmit,
  isSubmitting,
  errorMessage,
}: FeatureCreateFormProps) {
  const formId = useDialogFormId();
  console.log(values);
  const description = 'description' in values ? (values.description ?? '') : '';

  const defaultValues: BlockCreateFormValues = {
    name: '',
    description,
    status: values.status ?? 'active',
    manualAreaM2: values.manualAreaM2 ?? '',
  };
  const form = useAppForm({
    defaultValues,
    validators: {
      onSubmit: blockCreateFormSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      onSubmit({
        name: value.name,
        description: value.description ?? '',
        status: value.status,
        manualAreaM2:
          typeof value.manualAreaM2 === 'number'
            ? value.manualAreaM2
            : undefined,
      });
      formApi.reset();
    },
  });

  return (
    <form.AppForm>
      <form
        id={formId}
        dir="rtl"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
        className="space-y-4"
      >
        <form.AppField
          name="name"
          validators={{ onBlur: CreateBlockDto.shape.name }}
        >
          {(field) => (
            <field.TextField
              label="کد بلوک"
              placeholder="کد بلوک را وارد کنید"
              required
            />
          )}
        </form.AppField>

        <form.AppField
          name="description"
          validators={{ onBlur: CreateBlockDto.shape.description }}
        >
          {(field) => (
            <field.TextareaField
              label="توضیحات بلوک"
              placeholder="توضیحات بلوک را وارد کنید"
            />
          )}
        </form.AppField>

        <form.AppField
          name="manualAreaM2"
          validators={{ onBlur: blockCreateFormSchema.shape.manualAreaM2 }}
        >
          {(field) => (
            <field.NumberField
              label="مساحت دستی (متر مربع)"
              placeholder="اختیاری"
              min={0}
              step={0.01}
            />
          )}
        </form.AppField>

        <form.AppField
          name="status"
          validators={{ onBlur: CreateBlockDto.shape.status }}
        >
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

        {errorMessage && (
          <p role="alert" className="text-sm text-action-error">
            {errorMessage}
          </p>
        )}

        <form.Subscribe
          selector={(state) => ({
            canSubmit: state.canSubmit,
            isSubmitting: state.isSubmitting,
          })}
        >
          {(state) => (
            <DialogFooter>
              <div>
                <form.SubmitButton
                  label="ثبت بلوک"
                  disabled={
                    !state.canSubmit || state.isSubmitting || isSubmitting
                  }
                />
              </div>
            </DialogFooter>
          )}
        </form.Subscribe>
      </form>
    </form.AppForm>
  );
}
