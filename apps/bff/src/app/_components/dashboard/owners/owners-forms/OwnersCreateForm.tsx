'use client';

import { useState } from 'react';
import { CreateOwnerDto } from '@zaminnegar/api-client';
import type { z } from 'zod';
import { useAppForm } from '@/app/_components/form/hooks/form';
import {
  DialogContentTransition,
  DialogFooter,
  useDialogFormId,
} from '@/app/_components/Dialog';
import OwnerParcelsStep, { type OwnerParcelShare } from './OwnerParcelsStep';

interface OwnersCreateFormProps {
  isSubmitting?: boolean;
  onCreate: (
    value: z.output<typeof CreateOwnerDto>,
    shares: OwnerParcelShare[],
  ) => void | Promise<void>;
  onStepChange: (step: 0 | 1) => void;
}

export default function OwnersCreateForm({
  isSubmitting = false,
  onCreate,
  onStepChange,
}: OwnersCreateFormProps) {
  const formId = useDialogFormId();
  const [activeStep, setActiveStep] = useState<0 | 1>(0);
  const [ownerValues, setOwnerValues] = useState<z.output<
    typeof CreateOwnerDto
  >>();

  const defaultValues: z.input<typeof CreateOwnerDto> = {
    name: '',
    nationalId: '',
    phone: '',
    email: '',
    secondPhoneNumber: '',
    notes: '',
    dateOfBirth: null,
    fatherName: '',
    status: 'pending',
    type: 'owner',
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
        secondPhoneNumber: value.secondPhoneNumber || null,
        notes: value.notes || null,
        dateOfBirth: value.dateOfBirth || null,
        fatherName: value.fatherName || null,
      });
      setOwnerValues(owner);
      setActiveStep(1);
      onStepChange(1);
    },
  });

  return (
    <form.AppForm>
      <DialogContentTransition transitionKey={activeStep}>
        {activeStep === 0 ? (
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
            <form.AppField name="name">
              {(field) => (
                <field.TextField
                  label="نام مالک"
                  placeholder="نام مالک را وارد کنید"
                  required
                />
              )}
            </form.AppField>

            <form.AppField name="nationalId">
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

            <form.AppField name="secondPhoneNumber">
              {(field) => (
                <field.TextField
                  label="شماره تلفن دوم"
                  placeholder="شماره تلفن دوم مالک را وارد کنید"
                  type="tel"
                />
              )}
            </form.AppField>

            <form.AppField name="dateOfBirth">
              {(field) => (
                <field.TextField label="تاریخ تولد" type="date" />
              )}
            </form.AppField>

            <form.AppField name="fatherName">
              {(field) => (
                <field.TextField
                  label="نام پدر"
                  placeholder="نام پدر مالک را وارد کنید"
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

            <form.AppField name="type">
              {(field) => (
                <field.SelectField
                  label="نوع مالک"
                  required
                  options={[
                    { label: 'مالک', value: 'owner' },
                    { label: 'نماینده', value: 'representative' },
                    { label: 'وارث', value: 'heir' },
                  ]}
                />
              )}
            </form.AppField>

            <DialogFooter>
              <form.SubmitButton
                label="مرحله بعد"
                disabled={isSubmitting}
              />
            </DialogFooter>
          </form>
        ) : (
          <OwnerParcelsStep
            key="owner-parcels-create"
            isSubmitting={isSubmitting}
            onBack={() => {
              setActiveStep(0);
              onStepChange(0);
            }}
            onSubmit={async (shares) => {
              if (!ownerValues) return;
              await onCreate(ownerValues, shares);
            }}
            submitLabel="ایجاد مالک"
          />
        )}
      </DialogContentTransition>
    </form.AppForm>
  );
}
