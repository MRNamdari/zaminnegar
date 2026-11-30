'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/app/_lib/api.client';
import {
  hasFullOwnership,
  ParcelOwnershipEditor,
  type ParcelOwnershipShare,
} from '@/app/_components/dashboard/parcels/ParcelOwnershipEditor';
import type { FeatureCreateFormProps } from './feature-create-form.types';

export type ParcelOwnersFormProps = Omit<FeatureCreateFormProps, 'draft'> & {
  submitLabel?: string;
  submitDisabled?: boolean;
};

export function ParcelOwnersForm({
  values,
  onSubmit,
  onBack,
  onCancel,
  isSubmitting,
  errorMessage,
  submitLabel = 'ثبت قطعه و مالکیت‌ها',
  submitDisabled = false,
}: ParcelOwnersFormProps) {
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
    if (!hasFullOwnership(selectedOwners)) {
      setFormError('برای ثبت قطعه، مجموع سهم مالکان باید دقیقاً ۱۰۰٪ باشد.');
      return;
    }

    onSubmit({ ownerships: selectedOwners });
  };

  return (
    <div className="space-y-5">
      {!isCurrentUserPending && !projectId && (
        <p className="text-sm text-action-error" role="alert">
          پروژهٔ فعالی برای دریافت مالکان انتخاب نشده است.
        </p>
      )}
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

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="min-h-11 rounded-lg border border-border px-4 text-sm hover:bg-surface-hover disabled:opacity-50"
        >
          انصراف
        </button>
        <button
          type="button"
          onClick={handleContinue}
          disabled={
            isSubmitting ||
            submitDisabled ||
            !hasFullOwnership(selectedOwners) ||
            areOwnersError ||
            !projectId ||
            areOwnersLoading
          }
          className="min-h-11 rounded-lg bg-action-primary px-4 text-sm font-medium text-black-fixed hover:bg-action-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? 'در حال ثبت...' : submitLabel}
        </button>
      </div>
      <button
        type="button"
        onClick={() => onBack({ ownerships: selectedOwners })}
        disabled={isSubmitting}
        className="w-full rounded-lg p-3 bg-surface text-sm text-text hover:bg-surface-hover disabled:opacity-50"
      >
        مرحله قبل
      </button>
    </div>
  );
}
