'use client';

import { useMemo, useState } from 'react';
import type { OwnerResponseDto } from '@zaminnegar/api-client';
import { Trash2, UserPlus } from 'lucide-react';
import { useAppForm } from '@/app/_components/form/hooks/form';

export type ParcelOwnershipShare = {
  ownerId: string;
  sharePct: number;
};

interface ParcelOwnershipEditorProps {
  selectedOwners: ParcelOwnershipShare[];
  onChange: (owners: ParcelOwnershipShare[]) => void;
  availableOwners: OwnerResponseDto[];
  isLoading: boolean;
  isError: boolean;
}

export function ParcelOwnershipEditor({
  selectedOwners,
  onChange,
  availableOwners,
  isLoading,
  isError,
}: ParcelOwnershipEditorProps) {
  const [formError, setFormError] = useState<string>();
  const [ownerSearch, setOwnerSearch] = useState('');
  const [selectedOwnerId, setSelectedOwnerId] = useState('');
  const selectableOwners = useMemo(() => {
    const searchQuery = ownerSearch.trim().toLocaleLowerCase();
    const matchingOwners = availableOwners.filter(
      (owner) =>
        !selectedOwners.some((selected) => selected.ownerId === owner.id) &&
        (!searchQuery ||
          owner.name.toLocaleLowerCase().includes(searchQuery) ||
          owner.nationalId.toLocaleLowerCase().includes(searchQuery)),
    );

    return (searchQuery ? matchingOwners : matchingOwners.slice(0, 3)).slice(
      0,
      10,
    );
  }, [availableOwners, ownerSearch, selectedOwners]);

  const form = useAppForm({
    defaultValues: {
      sharePct: '' as number | '',
    },
    onSubmit: async ({ value, formApi }) => {
      setFormError(undefined);
      if (
        !selectedOwnerId ||
        value.sharePct === '' ||
        !Number.isFinite(value.sharePct) ||
        value.sharePct <= 0 ||
        value.sharePct > 100 ||
        !hasSupportedPrecision(value.sharePct)
      ) {
        setFormError('مالک و درصد سهم معتبر را انتخاب کنید.');
        return;
      }

      if (selectedOwners.some((owner) => owner.ownerId === selectedOwnerId)) {
        setFormError('این مالک قبلاً به فهرست اضافه شده است.');
        return;
      }

      const currentTotal = getOwnershipTotal(selectedOwners);
      const newShare = Math.round(value.sharePct * 10000);
      if (currentTotal + newShare > 1_000_000) {
        setFormError('مجموع سهم مالکان نمی‌تواند بیشتر از ۱۰۰٪ باشد.');
        return;
      }

      onChange([
        ...selectedOwners,
        { ownerId: selectedOwnerId, sharePct: value.sharePct },
      ]);
      setSelectedOwnerId('');
      setOwnerSearch('');
      formApi.reset({ sharePct: '' });
    },
  });

  const totalShare = getOwnershipTotal(selectedOwners);
  const ownerById = new Map(availableOwners.map((owner) => [owner.id, owner]));

  const updateShare = (ownerId: string, value: string) => {
    const sharePct = value === '' ? 0 : Number(value);
    onChange(
      selectedOwners.map((owner) =>
        owner.ownerId === ownerId ? { ...owner, sharePct } : owner,
      ),
    );
  };

  return (
    <form.AppForm>
      <section dir="rtl" className="space-y-3">
        {isLoading && (
          <p className="text-sm text-text/65" role="status">
            در حال دریافت فهرست مالکان...
          </p>
        )}
        {isError && (
          <p className="text-sm text-action-error" role="alert">
            دریافت فهرست مالکان ناموفق بود. لطفاً دوباره تلاش کنید.
          </p>
        )}
        {!isLoading && !isError && availableOwners.length === 0 && (
          <p className="rounded-xl bg-surface p-4 text-sm text-text/70">
            هنوز مالکی برای این پروژه ثبت نشده است.
          </p>
        )}

        <div className="flex flex-col items-end gap-3 rounded-xl border border-border p-3 sm:grid-cols-[minmax(0,1fr)_180px_auto]">
          <div className="w-full">
            <label className="block text-foreground mb-2">
              جستجوی مالک
              <input
                type="search"
                value={ownerSearch}
                onChange={(event) => {
                  setOwnerSearch(event.target.value);
                  setSelectedOwnerId('');
                }}
                placeholder="نام یا کد ملی مالک را جستجو کنید"
                aria-label="جستجوی مالک"
                className="w-full px-2.5 py-4 text-text font-medium rounded-lg bg-surface outline-none"
                disabled={isLoading || isError}
              />
            </label>
            <div
              role="group"
              aria-label="نتایج جستجوی مالک"
              className="max-h-48 overflow-y-auto rounded-lg border border-border bg-background"
            >
              {selectableOwners.map((owner) => (
                <button
                  key={owner.id}
                  type="button"
                  aria-pressed={selectedOwnerId === owner.id}
                  onClick={() => setSelectedOwnerId(owner.id)}
                  className={`block min-h-10 w-full px-3 py-2 text-right text-sm transition hover:bg-surface-hover ${
                    selectedOwnerId === owner.id
                      ? 'bg-surface-hover font-semibold text-foreground'
                      : 'text-text'
                  }`}
                >
                  {formatOwnerLabel(owner)}
                  {selectedOwnerId === owner.id && ' — انتخاب‌شده'}
                </button>
              ))}
              {!isLoading && !isError && selectableOwners.length === 0 && (
                <p className="px-3 py-2 text-sm text-text/65" role="status">
                  {ownerSearch.trim()
                    ? 'مالکی با این مشخصات پیدا نشد.'
                    : 'مالک قابل انتخابی باقی نمانده است.'}
                </p>
              )}
            </div>
          </div>
          <form.AppField name="sharePct">
            {(field) => (
              <field.NumberField
                label="درصد سهم"
                placeholder="مثلاً ۵۰"
                min={0.0001}
                max={100}
                step={0.0001}
              />
            )}
          </form.AppField>
          <form.SubmitButton
            type="button"
            onClick={() => void form.handleSubmit()}
            label="افزودن مالک"
            disabled={isLoading || isError || !selectedOwnerId}
            icon={UserPlus}
          />
        </div>

        {formError && (
          <p role="alert" className="text-sm text-action-error">
            {formError}
          </p>
        )}

        {selectedOwners.length > 0 && (
          <ul className="space-y-2" aria-label="مالکان انتخاب‌شده">
            {selectedOwners.map((ownerShare) => {
              const owner = ownerById.get(ownerShare.ownerId);
              return (
                <li
                  key={ownerShare.ownerId}
                  className="grid items-center gap-3 rounded-xl bg-surface p-3 sm:grid-cols-[minmax(0,1fr)_180px_auto]"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-foreground">
                      {owner
                        ? formatOwnerLabel(owner)
                        : `مالک ${ownerShare.ownerId}`}
                    </span>
                    <span className="mt-1 block text-xs text-text/60">
                      سهم مالک از قطعه
                    </span>
                  </span>
                  <label className="text-sm text-text">
                    درصد سهم
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.0001"
                      value={ownerShare.sharePct || ''}
                      aria-label={`درصد سهم ${owner?.name ?? 'مالک'}`}
                      onChange={(event) =>
                        updateShare(ownerShare.ownerId, event.target.value)
                      }
                      className="mt-1 min-h-11 w-full rounded-lg bg-background px-3 text-foreground outline-none focus:ring-2 focus:ring-action-primary"
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={`حذف ${owner?.name ?? 'مالک'} از فهرست`}
                    onClick={() =>
                      onChange(
                        selectedOwners.filter(
                          (selected) => selected.ownerId !== ownerShare.ownerId,
                        ),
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

        <div className="flex items-center justify-between rounded-xl bg-surface p-3 text-sm">
          <span className="text-text/70">مجموع سهم</span>
          <span
            className={
              selectedOwners.length === 0
                ? 'font-semibold text-text/70'
                : totalShare === 1_000_000
                  ? 'font-semibold text-emerald-600'
                  : 'font-semibold text-action-error'
            }
          >
            {selectedOwners.length === 0
              ? 'بدون مالک (اختیاری)'
              : `${(totalShare / 10000).toLocaleString('fa-IR', {
                  maximumFractionDigits: 4,
                })}٪ از ۱۰۰٪`}
          </span>
        </div>
      </section>
    </form.AppForm>
  );
}

export function getOwnershipTotal(owners: ParcelOwnershipShare[]): number {
  return owners.reduce(
    (total, owner) => total + Math.round(owner.sharePct * 10000),
    0,
  );
}

export function hasFullOwnership(owners: ParcelOwnershipShare[]): boolean {
  return (
    owners.length > 0 &&
    getOwnershipTotal(owners) === 1_000_000 &&
    owners.every(
      ({ sharePct }) =>
        Number.isFinite(sharePct) &&
        sharePct > 0 &&
        sharePct <= 100 &&
        hasSupportedPrecision(sharePct),
    )
  );
}

function formatOwnerLabel(owner: OwnerResponseDto): string {
  return `${owner.name} · ${owner.nationalId}`;
}

function hasSupportedPrecision(value: number): boolean {
  return Number(value.toFixed(4)) === value;
}
