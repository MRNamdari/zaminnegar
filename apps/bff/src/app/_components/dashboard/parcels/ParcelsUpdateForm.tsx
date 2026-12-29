'use client';

import type {
  ParcelResponseDto,
  UpdateParcelDto as UpdateParcelValues,
} from '@zaminnegar/api-client';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '@/app/_lib/api.client';
import {
  ParcelCreateForm,
  type ParcelCreateFormProps,
} from '@/app/_components/dashboard/map/ParcelCreateForm';
import {
  ParcelOwnersForm,
  type ParcelOwnersFormProps,
} from '@/app/_components/dashboard/map/ParcelOwnersForm';
import { DialogContentTransition } from '@/app/_components/Dialog';
import type { FeatureCreateValues } from '@/app/_components/dashboard/map/feature-create-form.types';
import type { ParcelOwnershipShare } from './ParcelOwnershipEditor';

interface ParcelsUpdateFormProps {
  parcel?: ParcelResponseDto;
  isOpen: boolean;
  isSubmitting: boolean;
  onStepChange: (step: 0 | 1) => void;
  onUpdate: (
    value: UpdateParcelValues,
    ownerships: ParcelOwnershipShare[],
    initialOwnerships: ParcelOwnershipShare[],
  ) => void | Promise<void>;
}

export default function ParcelsUpdateForm({
  parcel,
  isOpen,
  isSubmitting,
  onStepChange,
  onUpdate,
}: ParcelsUpdateFormProps) {
  const [activeStep, setActiveStep] = useState<0 | 1>(0);
  const [values, setValues] = useState<Partial<FeatureCreateValues>>({
    name: parcel?.name ?? '',
    status: parcel?.status ?? 'active',
    manualAreaM2: parcel?.boundary?.manualAreaM2 ?? undefined,
  });

  const parcelOwnershipsQuery = api.get('/parcels/{id}/owners', {
    path: { id: parcel?.id ?? '' },
  }).queryOptions;
  const {
    data: parcelOwnerships,
    isPending: areParcelOwnershipsPending,
    isError: areParcelOwnershipsError,
  } = useQuery({
    ...parcelOwnershipsQuery,
    enabled: isOpen && Boolean(parcel?.id),
  });
  const initialOwnerships: ParcelOwnershipShare[] =
    parcelOwnerships?.map(({ ownerId, sharePct }) => ({ ownerId, sharePct })) ??
    [];

  useEffect(() => {
    if (!isOpen) {
      setActiveStep(0);
      setValues({});
      onStepChange(0);
      return;
    }

    setActiveStep(0);
    setValues({
      name: parcel?.name ?? '',
      status: parcel?.status ?? 'active',
      manualAreaM2: parcel?.boundary?.manualAreaM2 ?? undefined,
    });
    onStepChange(0);
  }, [
    isOpen,
    onStepChange,
    parcel?.boundary?.manualAreaM2,
    parcel?.id,
    parcel?.name,
    parcel?.status,
  ]);

  const handleParcelInformationSubmit: ParcelCreateFormProps['onSubmit'] = (
    nextValues,
  ) => {
    setValues((current) => ({ ...current, ...nextValues }));
    setActiveStep(1);
    onStepChange(1);
  };

  const handleOwnersSubmit: ParcelOwnersFormProps['onSubmit'] = async (
    nextValues,
  ) => {
    const updatedValues = { ...values, ...nextValues };
    setValues(updatedValues);

    if (!updatedValues.name || !updatedValues.status) {
      return;
    }

    const ownerships =
      'ownerships' in updatedValues ? updatedValues.ownerships ?? [] : [];

    await onUpdate(
      {
        name: updatedValues.name,
        status: updatedValues.status,
        manualAreaM2:
          updatedValues.manualAreaM2 ??
          (parcel?.boundary?.manualAreaM2 != null ? null : undefined),
      },
      ownerships,
      initialOwnerships,
    );
  };

  const formProps: Omit<ParcelCreateFormProps, 'values' | 'onSubmit'> = {
    onBack: () => {
      setActiveStep(0);
      onStepChange(0);
    },
    showCancel: false,
    isFirst: activeStep === 0,
    isLast: false,
    isSubmitting,
    errorMessage: undefined,
  };

  if (!isOpen || !parcel) return null;

  if (activeStep === 0) {
    return (
      <DialogContentTransition transitionKey="parcel-information">
        <ParcelCreateForm
          {...formProps}
          values={values}
          onSubmit={handleParcelInformationSubmit}
        />
      </DialogContentTransition>
    );
  }

  const ownerFormProps: Omit<ParcelOwnersFormProps, 'values' | 'onSubmit'> = {
    onBack: (backValues) => {
      if (backValues) {
        setValues((current) => ({ ...current, ...backValues }));
      }
      setActiveStep(0);
      onStepChange(0);
    },
    isFirst: false,
    isLast: true,
    isSubmitting,
    errorMessage: areParcelOwnershipsError
      ? 'دریافت مالکان فعلی قطعه ناموفق بود. لطفاً دوباره تلاش کنید.'
      : undefined,
    submitLabel: 'ذخیره تغییرات',
    submitDisabled: areParcelOwnershipsPending || areParcelOwnershipsError,
  };

  return (
    <DialogContentTransition transitionKey="parcel-owners">
      <ParcelOwnersForm
        {...ownerFormProps}
        key={`${parcel.id}-${parcelOwnerships ? 'loaded' : 'loading'}`}
        values={{
          ...values,
          ownerships:
            'ownerships' in values
              ? values.ownerships ?? initialOwnerships
              : initialOwnerships,
        }}
        onSubmit={handleOwnersSubmit}
      />
    </DialogContentTransition>
  );
}
