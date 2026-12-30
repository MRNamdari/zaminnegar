'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Trash2, UserPlus } from 'lucide-react';
import { useAppForm } from '@/app/_components/form/hooks/form';
import { api } from '@/app/_lib/api.client';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';

export type OwnerParcelShare = {
  parcelId: string;
  sharePct: number;
};

interface OwnerParcelsStepProps {
  ownerId?: string;
  isSubmitting: boolean;
  onBack: (shares: OwnerParcelShare[]) => void;
  onSubmit: (
    shares: OwnerParcelShare[],
    initialShares: OwnerParcelShare[],
  ) => void | Promise<void>;
  submitLabel: string;
}

export default function OwnerParcelsStep({
  ownerId,
  isSubmitting,
  onBack,
  onSubmit,
  submitLabel,
}: OwnerParcelsStepProps) {
  const formId = useDialogFormId();
  const [selectedParcels, setSelectedParcels] = useState<OwnerParcelShare[]>(
    [],
  );
  const [initializedOwnerId, setInitializedOwnerId] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [parcelSearch, setParcelSearch] = useState('');
  const [selectedParcelId, setSelectedParcelId] = useState('');

  const currentUserQuery = api.get('/auth/me').queryOptions;
  const { data: currentUser, isPending: isCurrentUserPending } =
    useQuery(currentUserQuery);
  const projectId = currentUser?.activeProjectId;
  const parcelsQuery = api.get('/parcels', {
    query: { projectId: projectId ?? undefined, limit: 100 },
  }).queryOptions;
  const {
    data: parcelsResponse,
    isPending: areParcelsPending,
    isError: areParcelsError,
  } = useQuery({ ...parcelsQuery, enabled: Boolean(projectId) });
  const availableParcels = parcelsResponse?.items ?? [];
  const getAllocatedShare = (parcel: (typeof availableParcels)[number]) =>
    (parcel.ownerships ?? [])
      .filter((ownership) => ownership.ownerId !== ownerId)
      .reduce(
        (total, ownership) => total + Math.round(ownership.sharePct * 10_000),
        0,
      );
  const getAvailableShare = (parcel: (typeof availableParcels)[number]) => {
    const assignedToOwner = selectedParcels
      .filter((share) => share.parcelId === parcel.id)
      .reduce(
        (total, share) => total + Math.round(share.sharePct * 10_000),
        0,
      );
    return Math.max(
      0,
      1_000_000 - getAllocatedShare(parcel) - assignedToOwner,
    );
  };

  const initialShares = useMemo<OwnerParcelShare[]>(
    () =>
      ownerId
        ? availableParcels.flatMap((parcel) =>
            (parcel.ownerships ?? [])
              .filter((ownership) => ownership.ownerId === ownerId)
              .map(({ parcelId, sharePct }) => ({ parcelId, sharePct })),
          )
        : [],
    [availableParcels, ownerId],
  );

  useEffect(() => {
    if (!ownerId) {
      if (initializedOwnerId !== undefined) {
        setSelectedParcels([]);
        setInitializedOwnerId(undefined);
      }
      return;
    }
    if (!parcelsResponse || initializedOwnerId === ownerId) return;

    setSelectedParcels(initialShares);
    setInitializedOwnerId(ownerId);
  }, [ownerId, parcelsResponse, initializedOwnerId, initialShares]);

  const form = useAppForm({
    defaultValues: {
      sharePct: '' as number | '',
    },
    onSubmit: async ({ value, formApi }) => {
      setFormError(undefined);
      if (
        !selectedParcelId ||
        value.sharePct === '' ||
        !Number.isFinite(value.sharePct) ||
        value.sharePct < 0.0001 ||
        value.sharePct > 100 ||
        Number(value.sharePct.toFixed(4)) !== value.sharePct
      ) {
        setFormError('قطعه و درصد سهم معتبر را وارد کنید.');
        return;
      }
      const parcel = availableParcels.find(({ id }) => id === selectedParcelId);
      const requestedShare = Math.round(value.sharePct * 10_000);
      const availableShare = parcel ? getAvailableShare(parcel) : 0;
      if (requestedShare > availableShare) {
        setFormError('درصد واردشده از سهم باقی‌ماندهٔ قطعه بیشتر است.');
        return;
      }

      setSelectedParcels((current) => {
        const existingShare = current.find(
          ({ parcelId }) => parcelId === selectedParcelId,
        );
        if (!existingShare) {
          return [
            ...current,
            { parcelId: selectedParcelId, sharePct: value.sharePct as number },
          ];
        }

        return current.map((share) =>
          share.parcelId === selectedParcelId
            ? {
                ...share,
                sharePct:
                  (Math.round(share.sharePct * 10_000) + requestedShare) /
                  10_000,
              }
            : share,
        );
      });
      setSelectedParcelId('');
      setParcelSearch('');
      formApi.reset({ sharePct: '' });
    },
  });

  const isLoading =
    isCurrentUserPending ||
    Boolean(projectId && areParcelsPending) ||
    (Boolean(ownerId) && !parcelsResponse);
  const isError = areParcelsError || (!isCurrentUserPending && !projectId);
  const parcelById = new Map(
    availableParcels.map((parcel) => [parcel.id, parcel]),
  );
  const searchQuery = parcelSearch.trim().toLocaleLowerCase();
  const matchingParcels = availableParcels.filter((parcel) => {
    return !searchQuery || parcel.name.toLocaleLowerCase().includes(searchQuery);
  });
  const selectableParcels = matchingParcels;
  const hasInitialSharesLoaded = !ownerId || parcelsResponse !== undefined;
  const hasInvalidShare = selectedParcels.some(
    ({ sharePct }) =>
      !Number.isFinite(sharePct) ||
      sharePct < 0.0001 ||
      sharePct > 100 ||
      Number(sharePct.toFixed(4)) !== sharePct,
  );
  const canSubmitWithoutParcels =
    !ownerId && selectedParcels.length === 0;
  const canSubmit =
    !hasInvalidShare &&
    (canSubmitWithoutParcels ||
      (hasInitialSharesLoaded && !isLoading && !isError));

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
      >
        <div className="space-y-5">
          {!isCurrentUserPending && !projectId && (
            <p role="alert" className="text-sm text-action-error">
              پروژهٔ فعالی برای دریافت قطعه‌ها انتخاب نشده است.
            </p>
          )}
          {isLoading && (
            <p role="status" className="text-sm text-text/65">
              در حال دریافت قطعه‌ها...
            </p>
          )}
          {isError && projectId && (
            <p role="alert" className="text-sm text-action-error">
              دریافت قطعه‌ها ناموفق بود. لطفاً دوباره تلاش کنید.
            </p>
          )}

          <div className="space-y-3">
            <h3 className="font-semibold text-foreground">
              قطعه‌ها و درصد سهم
            </h3>
            <p className="text-sm text-text/70">
              اختصاص قطعه اختیاری است؛ می‌توانید مالک را بدون قطعه ایجاد کنید و
              بعداً قطعه‌ها را اختصاص دهید.
            </p>
            <div className="bg-surface-muted/50 p-3 flex flex-col gap-2 rounded-xl">
              <label className="block text-foreground mb-2">
                جستجوی قطعه
                <input
                  type="search"
                  value={parcelSearch}
                  onChange={(event) => {
                    setParcelSearch(event.target.value);
                    setSelectedParcelId('');
                  }}
                  placeholder="نام قطعه را جستجو کنید"
                  aria-label="جستجوی قطعه"
                  className="w-full px-2.5 py-4 text-text font-medium rounded-lg bg-surface outline-none"
                  disabled={isLoading || isError}
                />
              </label>
              <div
                role="group"
                aria-label="نتایج جستجوی قطعه"
                className="max-h-48 overflow-y-auto rounded-lg border border-border bg-background"
              >
                {selectableParcels.map((parcel) => {
                  const availableShare = getAvailableShare(parcel);
                  const isUnavailable = availableShare === 0;

                  return (
                    <button
                      key={parcel.id}
                      type="button"
                      disabled={isUnavailable}
                      aria-pressed={selectedParcelId === parcel.id}
                      onClick={() => setSelectedParcelId(parcel.id)}
                      className={`flex min-h-10 w-full items-center justify-between gap-3 px-3 py-2 text-right text-sm transition hover:bg-surface-hover ${
                        selectedParcelId === parcel.id
                          ? 'bg-surface-hover font-semibold text-foreground'
                          : 'text-text'
                      } disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent`}
                    >
                      <span className="min-w-0 truncate">{parcel.name}</span>
                      <span className="shrink-0 rounded-full bg-surface px-2 py-1 text-xs text-text/70">
                        سهم قابل واگذاری:{' '}
                        {(availableShare / 10_000).toLocaleString('fa-IR', {
                          maximumFractionDigits: 4,
                        })}
                        ٪
                      </span>
                      {selectedParcelId === parcel.id && (
                        <span className="shrink-0 text-xs text-white bg-black-fixed p-2 rounded-lg">
                          انتخاب‌شده
                        </span>
                      )}
                    </button>
                  );
                })}
                {!isLoading && !isError && selectableParcels.length === 0 && (
                  <p className="px-3 py-2 text-sm text-text/65" role="status">
                    {searchQuery
                      ? 'قطعه‌ای با این نام پیدا نشد.'
                      : 'قطعه‌ای برای نمایش وجود ندارد.'}
                  </p>
                )}
              </div>
              <form.AppField name="sharePct">
                {(field) => (
                  <field.NumberField
                    label="درصد سهم در این قطعه"
                    placeholder="مثلاً ۵۰"
                    min={0.0001}
                    max={100}
                    step={0.0001}
                  />
                )}
              </form.AppField>
              <form.SubmitButton
                label="افزودن قطعه"
                disabled={isLoading || isError || !selectedParcelId}
                icon={UserPlus}
              />
            </div>
            {formError && (
              <p role="alert" className="text-sm text-action-error">
                {formError}
              </p>
            )}
            {hasInvalidShare && (
              <p role="alert" className="text-sm text-action-error">
                درصد سهم هر قطعه باید بین ۰٫۰۰۰۱ تا ۱۰۰ باشد.
              </p>
            )}
          </div>
          {selectedParcels.length > 0 && (
            <ul className="space-y-2" aria-label="قطعه‌های انتخاب‌شده">
              {selectedParcels.map(({ parcelId, sharePct }) => {
                const parcel = parcelById.get(parcelId);
                return (
                  <li
                    key={parcelId}
                    className="grid items-center gap-3 rounded-xl bg-surface p-3 sm:grid-cols-[minmax(0,1fr)_180px_auto]"
                  >
                    <span className="min-w-0 truncate font-medium text-foreground">
                      {parcel?.name ?? `قطعه ${parcelId}`}
                    </span>
                    <label className="text-sm text-text">
                      درصد سهم
                      <input
                        type="number"
                        min="0.0001"
                        max="100"
                        step="0.0001"
                        value={sharePct || ''}
                        aria-label={`درصد سهم قطعه ${parcel?.name ?? ''}`}
                        onChange={(event) => {
                          const nextShare =
                            event.target.value === ''
                              ? 0
                              : Number(event.target.value);
                          setSelectedParcels((current) =>
                            current.map((item) =>
                              item.parcelId === parcelId
                                ? { ...item, sharePct: nextShare }
                                : item,
                            ),
                          );
                        }}
                        className="mt-1 min-h-11 w-full rounded-lg bg-background px-3 text-foreground outline-none focus:ring-2 focus:ring-action-primary"
                      />
                    </label>
                    <button
                      type="button"
                      aria-label={`حذف قطعه ${parcel?.name ?? ''}`}
                      onClick={() =>
                        setSelectedParcels((current) =>
                          current.filter((item) => item.parcelId !== parcelId),
                        )
                      }
                      className="flex size-11 items-center justify-center rounded-lg text-action-error transition hover:bg-action-error/10"
                    >
                      <Trash2 size={18} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <DialogFooter>
            <div className="flex items-stretch gap-3">
              <div className="flex w-full gap-4">
                <button
                  type="button"
                  onClick={() => onBack(selectedParcels)}
                  disabled={isSubmitting}
                  className="w-full cursor-pointer rounded-lg bg-surface p-4 font-medium text-text hover:bg-surface-hover disabled:opacity-50"
                >
                  مرحله قبل
                </button>
                <form.SubmitButton
                  type="button"
                  onClick={() => void onSubmit(selectedParcels, initialShares)}
                  label={submitLabel}
                  loadingText="در حال ثبت..."
                  isLoading={isSubmitting}
                  disabled={!canSubmit}
                />
              </div>
            </div>
          </DialogFooter>
        </div>
      </form>
    </form.AppForm>
  );
}
