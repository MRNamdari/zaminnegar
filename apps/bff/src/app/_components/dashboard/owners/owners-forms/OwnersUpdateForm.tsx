'use client';

import { useEffect, useState } from 'react';
import type {
  OwnerResponseDto,
  UpdateOwnerDto as UpdateOwnerValues,
} from '@zaminnegar/api-client';
import { useAppForm } from '@/app/_components/form/hooks/form';
import {
  DialogContentTransition,
  DialogFooter,
  useDialogFormId,
} from '@/app/_components/Dialog';
import OwnerParcelsStep, { type OwnerParcelShare } from './OwnerParcelsStep';

function dateToInput(value: Date | string | null | undefined): string {
  if (!value) return '';
  return typeof value === 'string'
    ? value.slice(0, 10)
    : value.toISOString().slice(0, 10);
}

interface OwnersUpdateFormProps {
  owner?: OwnerResponseDto;
  isOpen: boolean;
  isSubmitting?: boolean;
  onUpdate: (
    value: UpdateOwnerValues,
    shares: OwnerParcelShare[],
    initialShares: OwnerParcelShare[],
  ) => void | Promise<void>;
  onStepChange: (step: 0 | 1) => void;
}

export default function OwnersUpdateForm({
  owner,
  onUpdate,
  onStepChange,
  isOpen,
  isSubmitting = false,
}: OwnersUpdateFormProps) {
  const formId = useDialogFormId();
  const [activeStep, setActiveStep] = useState<0 | 1>(0);
  const [ownerValues, setOwnerValues] = useState<UpdateOwnerValues>();

  const form = useAppForm({
    defaultValues: {
      name: owner?.name ?? '',
      nationalId: owner?.nationalId ?? '',
      phone: owner?.phone ?? '',
      email: owner?.email ?? '',
      secondPhoneNumber: owner?.secondPhoneNumber ?? '',
      notes: owner?.notes ?? '',
      dateOfBirth: dateToInput(owner?.dateOfBirth),
      fatherName: owner?.fatherName ?? '',
      status: owner?.status ?? 'pending',
      type: owner?.type ?? 'owner',
    },
    onSubmit: async ({ value }) => {
      setOwnerValues({
        ...value,
        phone: value.phone || null,
        email: value.email || null,
        secondPhoneNumber: value.secondPhoneNumber || null,
        notes: value.notes || null,
        dateOfBirth: value.dateOfBirth
          ? new Date(`${value.dateOfBirth}T00:00:00.000Z`)
          : null,
        fatherName: value.fatherName || null,
      });
      setActiveStep(1);
      onStepChange(1);
    },
  });

  useEffect(() => {
    if (!isOpen) {
      form.reset({
        name: '',
        nationalId: '',
        phone: '',
        email: '',
        secondPhoneNumber: '',
        notes: '',
        dateOfBirth: '',
        fatherName: '',
        status: 'pending',
        type: 'owner',
      });
      setOwnerValues(undefined);
      setActiveStep(0);
      onStepChange(0);
      return;
    }

    form.reset({
      name: owner?.name ?? '',
      nationalId: owner?.nationalId ?? '',
      phone: owner?.phone ?? '',
      email: owner?.email ?? '',
      secondPhoneNumber: owner?.secondPhoneNumber ?? '',
      notes: owner?.notes ?? '',
      dateOfBirth: dateToInput(owner?.dateOfBirth),
      fatherName: owner?.fatherName ?? '',
      status: owner?.status ?? 'pending',
      type: owner?.type ?? 'owner',
    });
    setOwnerValues(undefined);
    setActiveStep(0);
    onStepChange(0);
  }, [form, isOpen, onStepChange, owner]);

  if (!isOpen || !owner) return null;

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
            key={owner.id}
            ownerId={owner.id}
            isSubmitting={isSubmitting}
            onBack={() => {
              setActiveStep(0);
              onStepChange(0);
            }}
            onSubmit={async (shares, initialShares) => {
              if (!ownerValues) return;
              await onUpdate(ownerValues, shares, initialShares);
            }}
            submitLabel="ذخیره تغییرات"
          />
        )}
      </DialogContentTransition>
    </form.AppForm>
  );
}
