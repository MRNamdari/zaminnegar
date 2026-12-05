'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/app/_lib/api.client';
import {
  hasFullOwnership,
  ParcelOwnershipEditor,
  type ParcelOwnershipShare,
} from '@/app/_components/dashboard/parcels/ParcelOwnershipEditor';
import { useAppForm } from '@/app/_components/form/hooks/form';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';
import type { FeatureCreateFormProps } from './feature-create-form.types';

export type ParcelOwnersFormProps = Omit<
  FeatureCreateFormProps,
  'draft' | 'onCancel'
> & {
  submitLabel?: string;
  submitDisabled?: boolean;
};

export function ParcelOwnersForm({
  values,
  onSubmit,
  onBack,
  isSubmitting,
  errorMessage,
  submitLabel = 'ثبت قطعه',
  submitDisabled = false,
}: ParcelOwnersFormProps) {
  const formId = useDialogFormId();
  const [selectedOwners, setSelectedOwners] = useState<ParcelOwnershipShare[]>(
    'ownerships' in values ? values.ownerships ?? [] : [],
  );
  const [formError, setFormError] = useState<string>();

  const currentUserQuery = api.get('/auth/me').queryOptions;
  const { data: currentUser, isPending: isCurrentUserPending } =
    useQuery(currentUserQuery);
  const projectId = currentUser?.activeProjectId;
  const ownersQuery = api.get('/owners', {
    query: { projectId: projectId ?? undefined, limit: 100 },
  }).queryOptions;
  const {
    data: ownersResponse,
    isPending: areOwnersPending,
    isError: areOwnersError,
  } = useQuery({ ...ownersQuery, enabled: Boolean(projectId) });
  const availableOwners = ownersResponse?.items ?? [];
  const areOwnersLoading = isCurrentUserPending || areOwnersPending;

  const handleContinue = () => {
    if (selectedOwners.length > 0 && !hasFullOwnership(selectedOwners)) {
      setFormError('برای ثبت قطعه، مجموع سهم مالکان باید دقیقاً ۱۰۰٪ باشد.');
      return;
    }

    onSubmit({ ownerships: selectedOwners });
  };
  const canContinue =
    selectedOwners.length === 0 || hasFullOwnership(selectedOwners);
  const form = useAppForm({
    defaultValues: {},
    onSubmit: handleContinue,
  });

  return (
    <form.AppForm>
    <form
      id={formId}
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      className="space-y-5"
    >
      {!isCurrentUserPending && !projectId && (
        <p className="text-sm text-action-error" role="alert">
          پروژهٔ فعالی برای دریافت مالکان انتخاب نشده است.
        </p>
      )}
      <p className="text-sm text-text/70">
        اختصاص مالک اختیاری است؛ می‌توانید قطعه را بدون مالک ثبت کنید و بعداً
        مالک را اختصاص دهید. در صورت انتخاب مالک، مجموع سهم‌ها باید دقیقاً ۱۰۰٪
        باشد.
      </p>
      <ParcelOwnershipEditor
        selectedOwners={selectedOwners}
        onChange={setSelectedOwners}
        availableOwners={availableOwners}
        isLoading={areOwnersLoading}
        isError={areOwnersError || !projectId}
      />
      {(formError || errorMessage) && (
        <p role="alert" className="text-sm text-action-error">
          {formError ?? errorMessage}
        </p>
      )}

      <DialogFooter>
        <div className="flex items-stretch gap-3">
          <div className="flex w-full gap-4">
            <form.SubmitButton
              label={submitLabel}
              loadingText="در حال ثبت..."
              isLoading={isSubmitting}
              disabled={
                submitDisabled ||
                !canContinue ||
                (selectedOwners.length > 0 &&
                  (areOwnersError || !projectId || areOwnersLoading))
              }
            />
          </div>
          <button
            type="button"
            onClick={() => onBack({ ownerships: selectedOwners })}
            disabled={isSubmitting}
            className="w-full cursor-pointer rounded-lg bg-surface p-4 font-medium text-text hover:bg-surface-hover disabled:opacity-50"
          >
            مرحله قبل
          </button>
        </div>
      </DialogFooter>
    </form>
    </form.AppForm>
  );
}
