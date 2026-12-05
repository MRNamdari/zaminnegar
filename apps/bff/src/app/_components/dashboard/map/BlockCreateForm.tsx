'use client';

import { CreateBlockDto } from '@zaminnegar/api-client';
import type { z } from 'zod';
import { useAppForm } from '../../form/hooks/form';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';
import type { FeatureCreateFormProps } from './feature-create-form.types';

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

  const defaultValues: z.input<typeof CreateBlockDto> = {
    name: '',
    description,
    status: values.status ?? 'active',
  };
  const form = useAppForm({
    defaultValues,
    validators: {
      onSubmit: CreateBlockDto,
    },
    onSubmit: async ({ value, formApi }) => {
      onSubmit({
        name: value.name,
        description: value.description ?? '',
        status: value.status,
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
