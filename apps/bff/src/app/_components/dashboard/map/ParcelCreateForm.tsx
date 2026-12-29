'use client';

import { CreateParcelDto } from '@zaminnegar/api-client';
import { z } from 'zod';
import { useAppForm } from '../../form/hooks/form';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';
import type { FeatureCreateFormProps } from './feature-create-form.types';

type ParcelCreateFormValues = Omit<
  z.input<typeof CreateParcelDto>,
  'manualAreaM2'
> & {
  manualAreaM2: number | '';
};

const parcelCreateFormSchema = CreateParcelDto.extend({
  manualAreaM2: z
    .union([z.number().nonnegative(), z.literal('')]),
});

export type ParcelCreateFormProps = Omit<
  FeatureCreateFormProps,
  'draft' | 'onCancel'
> & {
  onCancel?: () => void;
  showCancel?: boolean;
};

export function ParcelCreateForm({
  values,
  onSubmit,
  onBack,
  onCancel,
  showCancel = false,
  isFirst,
  isLast,
  isSubmitting,
  errorMessage,
}: ParcelCreateFormProps) {
  const formId = useDialogFormId();
  const defaultValues: ParcelCreateFormValues = {
    name: values.name ?? '',
    status: values.status ?? 'active',
    manualAreaM2: values.manualAreaM2 ?? '',
  };
  const form = useAppForm({
    defaultValues,
    validators: {
      onSubmit: parcelCreateFormSchema,
    },
    onSubmit: async ({ value }) => {
      onSubmit({
        name: value.name,
        status: value.status,
        manualAreaM2:
          typeof value.manualAreaM2 === 'number'
            ? value.manualAreaM2
            : undefined,
      });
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
          validators={{ onBlur: CreateParcelDto.shape.name }}
        >
          {(field) => (
            <field.TextField
              label="کد قطعه"
              placeholder="کد قطعه را وارد کنید"
              required
            />
          )}
        </form.AppField>

        <form.AppField
          name="manualAreaM2"
          validators={{ onBlur: parcelCreateFormSchema.shape.manualAreaM2 }}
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
          validators={{ onBlur: CreateParcelDto.shape.status }}
        >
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
              <div className="flex items-stretch gap-3">
                {showCancel && onCancel && (
                  <button
                    type="button"
                    onClick={onCancel}
                    disabled={isSubmitting || state.isSubmitting}
                    className="flex-1 rounded-lg border border-border p-4 font-medium hover:bg-surface-hover disabled:opacity-50"
                  >
                    انصراف
                  </button>
                )}
                <div className="flex w-full gap-4">
                  <form.SubmitButton
                    label={isLast ? 'ثبت قطعه' : 'مرحله بعد'}
                    disabled={
                      !state.canSubmit || state.isSubmitting || isSubmitting
                    }
                  />
                </div>
                {!isFirst && (
                  <button
                    type="button"
                    onClick={() => onBack()}
                    disabled={isSubmitting}
                    className="w-full cursor-pointer rounded-lg p-4 font-medium text-text hover:bg-surface-hover disabled:opacity-50"
                  >
                    مرحله قبل
                  </button>
                )}
              </div>
            </DialogFooter>
          )}
        </form.Subscribe>
      </form>
    </form.AppForm>
  );
}
