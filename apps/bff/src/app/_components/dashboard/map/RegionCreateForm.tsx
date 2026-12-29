'use client';

import { CreateRegionDto } from '@zaminnegar/api-client';
import { z } from 'zod';
import { useAppForm } from '../../form/hooks/form';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';
import type { FeatureCreateFormProps } from './feature-create-form.types';

type RegionCreateFormValues = Omit<
  z.input<typeof CreateRegionDto>,
  'manualAreaM2'
> & {
  manualAreaM2: number | '';
};

const regionCreateFormSchema = CreateRegionDto.extend({
  manualAreaM2: z
    .union([z.number().nonnegative(), z.literal('')]),
});

export function RegionCreateForm({
  draft,
  values,
  onSubmit,
  isSubmitting,
  errorMessage,
}: FeatureCreateFormProps) {
  const formId = useDialogFormId();
  const description = 'description' in values ? (values.description ?? '') : '';

  const defaultValues: RegionCreateFormValues = {
    name: '',
    description,
    status: values.status ?? 'active',
    manualAreaM2: values.manualAreaM2 ?? '',
  };
  const form = useAppForm({
    defaultValues,
    validators: {
      onSubmit: regionCreateFormSchema,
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
          validators={{ onBlur: CreateRegionDto.shape.name }}
        >
          {(field) => (
            <field.TextField
              label="کد منطقه"
              placeholder="کد منطقه را وارد کنید"
              required
            />
          )}
        </form.AppField>

        <form.AppField
          name="description"
          validators={{ onBlur: CreateRegionDto.shape.description }}
        >
          {(field) => (
            <field.TextareaField
              label="توضیحات منطقه"
              placeholder="توضیحات منطقه را وارد کنید"
            />
          )}
        </form.AppField>

        <form.AppField
          name="manualAreaM2"
          validators={{ onBlur: regionCreateFormSchema.shape.manualAreaM2 }}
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
          validators={{ onBlur: CreateRegionDto.shape.status }}
        >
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
                  label="ثبت منطقه"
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
