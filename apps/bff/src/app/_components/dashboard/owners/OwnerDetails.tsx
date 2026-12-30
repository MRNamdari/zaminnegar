'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fromPromise, okAsync, errAsync } from 'neverthrow';
import { toast } from 'react-toastify';
import {
  CalendarDays,
  FingerprintPattern,
  LayoutPanelLeft,
  Mail,
  Phone,
  TextAlignEnd,
  TextInitial,
  UserRound,
  VectorPolygon,
} from 'lucide-react';
import { motion } from 'motion/react';

import {
  OwnerResponseDto,
  OwnershipWithParcelResponseDto,
  ParcelResponseDto,
  UpdateOwnerDto,
} from '@zaminnegar/api-client';

import { api } from '@/app/_lib/api.client';
import { faNum, toPersianNumber } from '@/app/util';

import { Dialog } from '../../Dialog';
import { containerVariants, itemVariants } from '../../animation-variants';

import { EditFeatureButton } from '../feature-details/EditFeatureButton';
import { TabsFeature } from '../feature-details/TabsFeature';

import { SvgPolygon, toSvgPolygon } from '../SvgPolygon';

import OwnersUpdateForm from './owners-forms/OwnersUpdateForm';
import { OwnerParcelShare } from './owners-forms/OwnerParcelsStep';

import { useUpdateOwnerMutation } from '@/app/features/owners/mutation';
import { saveOwnerParcelShares } from './owner-parcel-actions';

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

interface OwnerDetailsProps {
  id: string;
}

type EditStep = 0 | 1;

const OWNER_STATUS_LABELS: Record<OwnerResponseDto['status'], string> = {
  active: 'فعال',
  inactive: 'غیر فعال',
  pending: 'در انتظار تایید',
};

const PARCEL_STATUS_LABELS: Record<ParcelResponseDto['status'], string> = {
  active: 'فعال',
  inactive: 'غیر فعال',
};

const ERROR_MESSAGES = {
  ownerNotFound: 'مالک موردنظر پیدا نشد',
  updateOwner: 'ویرایش مالک با خطا مواجه شد',
  updateShares: 'ذخیره سهم قطعه‌های مالک با خطا مواجه شد',
  partialUpdate: 'اطلاعات مالک ذخیره شد، اما بروزرسانی قطعه‌ها کامل نشد',
  fetchOwner: 'خطا در دریافت اطلاعات مالک!',
};

// -----------------------------------------------------------------------------
// Utilities
// -----------------------------------------------------------------------------

const toError = (error: unknown): Error =>
  error instanceof Error ? error : new Error('An unexpected error occurred');

const getOwnerQueryOptions = (id: string) =>
  api.get('/owners/{id}', { path: { id } }).queryOptions;

const getOwnerParcelsQueryOptions = (id: string) =>
  api.get('/owners/{id}/parcels', { path: { id } }).queryOptions;

async function invalidateOwnerQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  id: string,
) {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: api.get('/owners').queryOptions.queryKey,
      refetchType: 'all',
    }),
    queryClient.invalidateQueries({
      queryKey: getOwnerQueryOptions(id).queryKey,
      refetchType: 'all',
    }),
    queryClient.invalidateQueries({
      queryKey: getOwnerParcelsQueryOptions(id).queryKey,
      refetchType: 'all',
    }),
    queryClient.invalidateQueries({
      queryKey: api.get('/parcels').queryOptions.queryKey,
      refetchType: 'all',
    }),
  ]);
}

// -----------------------------------------------------------------------------
// Main Component
// -----------------------------------------------------------------------------

export function OwnerDetails({ id }: OwnerDetailsProps) {
  const queryClient = useQueryClient();
  const updateOwnerMutation = useUpdateOwnerMutation();

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState<OwnerResponseDto>();
  const [editStep, setEditStep] = useState<EditStep>(0);

  const ownerQuery = useQuery(getOwnerQueryOptions(id));
  const parcelsQuery = useQuery(getOwnerParcelsQueryOptions(id));

  const owner = ownerQuery.data;
  const ownerships = parcelsQuery.data ?? [];

  // ---------------------------------------------------------------------------
  // Dialog
  // ---------------------------------------------------------------------------

  const closeEditDialog = () => {
    setIsEditDialogOpen(false);
    setSelectedOwner(undefined);
    setEditStep(0);
  };

  const openEditDialog = (owner: OwnerResponseDto) => {
    setSelectedOwner(owner);
    setEditStep(0);
    setIsEditDialogOpen(true);
  };

  // ---------------------------------------------------------------------------
  // Query Invalidation
  // ---------------------------------------------------------------------------

  const refreshQueries = async () => {
    await fromPromise(invalidateOwnerQueries(queryClient, id), toError).match(
      () => undefined,
      (error) => {
        console.error('Failed to invalidate owner queries:', error);
      },
    );
  };

  // ---------------------------------------------------------------------------
  // Mutations
  // ---------------------------------------------------------------------------

  const updateOwner = (value: UpdateOwnerDto) => {
    if (!selectedOwner) {
      return errAsync(new Error(ERROR_MESSAGES.ownerNotFound));
    }

    return fromPromise(
      updateOwnerMutation.mutateAsync({
        id: selectedOwner.id,
        value,
      }),
      toError,
    ).andThen((response) => {
      if (!response?.success) {
        return errAsync(
          new Error(response?.message ?? ERROR_MESSAGES.updateOwner),
        );
      }

      return okAsync(response);
    });
  };

  const updateParcelShares = (
    shares: OwnerParcelShare[],
    initialShares: OwnerParcelShare[],
  ) => {
    if (!selectedOwner) {
      return errAsync(new Error(ERROR_MESSAGES.ownerNotFound));
    }

    return fromPromise(
      saveOwnerParcelShares(selectedOwner.id, initialShares, shares),
      toError,
    );
  };

  const handleUpdateOwner = async (
    value: UpdateOwnerDto,
    shares: OwnerParcelShare[],
    initialShares: OwnerParcelShare[],
  ) => {
    if (!selectedOwner) return;

    // 1. Update owner information.
    const ownerResult = await updateOwner(value);

    if (ownerResult.isErr()) {
      console.error('Failed to update owner:', ownerResult.error);
      toast.error(ownerResult.error.message);
      return;
    }

    // 2. Update parcel shares.
    const sharesResult = await updateParcelShares(shares, initialShares);

    if (sharesResult.isErr()) {
      console.error('Failed to update parcel shares:', sharesResult.error);

      await refreshQueries();
      closeEditDialog();

      toast.error(
        `${ERROR_MESSAGES.partialUpdate}: ${sharesResult.error.message}`,
      );

      return;
    }

    // 3. Refresh related queries.
    await refreshQueries();

    closeEditDialog();

    toast.success('اطلاعات مالک و قطعه‌های او با موفقیت ویرایش شد');
  };

  // ---------------------------------------------------------------------------
  // Query States
  // ---------------------------------------------------------------------------

  if (ownerQuery.isPending) {
    return <p className="py-10 text-center">در حال دریافت اطلاعات مالک...</p>;
  }

  if (ownerQuery.isError || !owner) {
    return (
      <p className="py-10 text-center text-action-danger">
        {ERROR_MESSAGES.fetchOwner}
      </p>
    );
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <>
      <TabsFeature
        editButton={
          <EditFeatureButton
            onClick={() => openEditDialog(owner)}
            label="ویرایش مالک"
          />
        }
        items={[
          {
            label: 'قطعه های مالک',
            icon: LayoutPanelLeft,
            badge: owner.parcelsCount,
          },
          {
            label: 'جزئیات مالک',
            icon: VectorPolygon,
          },
        ]}
      >
        {[
          <Parcels
            key="parcels"
            ownerships={ownerships}
            isLoading={parcelsQuery.isPending}
            isError={parcelsQuery.isError}
          />,
          <GeneralInfo
            key="general-info"
            data={owner}
            ownerships={ownerships}
          />,
        ]}
      </TabsFeature>

      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            closeEditDialog();
            return;
          }

          setIsEditDialogOpen(true);
        }}
        title={editStep === 0 ? 'اطلاعات مالک' : 'قطعه‌های مالک'}
        description={
          editStep === 0
            ? `ویرایش اطلاعات مالک ${selectedOwner?.name ?? ''}`
            : 'اختصاص قطعه اختیاری است؛ قطعه‌ها و درصد سهم مالک را مشخص کنید.'
        }
        className="sm:max-w-3xl"
      >
        <OwnersUpdateForm
          owner={selectedOwner}
          onUpdate={handleUpdateOwner}
          isOpen={isEditDialogOpen}
          isSubmitting={updateOwnerMutation.isPending}
          onStepChange={setEditStep}
        />
      </Dialog>
    </>
  );
}

// -----------------------------------------------------------------------------
// General Information
// -----------------------------------------------------------------------------

interface GeneralInfoProps {
  data: OwnerResponseDto;
  ownerships: OwnershipWithParcelResponseDto[];
}

function GeneralInfo({ data, ownerships }: GeneralInfoProps) {
  const totalParcels = ownerships.length;

  return (
    <motion.div
      animate="visible"
      role="tabpanel"
      className="mt-10 grid w-full grid-cols-12 gap-4"
    >
      {/* Owner Area */}

      <motion.div
        variants={itemVariants}
        className="left-box col-span-4 h-full"
      >
        <div className="flex h-full w-full flex-col items-start justify-between gap-10 rounded-xl bg-black-fixed p-6">
          <div className="flex place-self-end items-center gap-2">
            <span className="text-md font-normal text-white">
              مساحت کل سهم مالک
            </span>

            <span className="rounded-lg bg-coal-fixed p-2 text-action-primary">
              <UserRound />
            </span>
          </div>

          <div className="grid h-full w-full grid-cols-2 grid-rows-3 gap-2">

            {ownerships.map((ownership) => (
              <OwnerParcelCard
                key={ownership.parcel.id}
                ownership={ownership}
                compact
              />
            ))}
          </div>

          <div className="flex place-self-center items-center gap-4">
            <span className="text-lg font-normal text-white">متر مربع</span>

            <h3 className="text-4xl font-bold text-action-primary">
              {toPersianNumber(data.totalArea)}
            </h3>
          </div>
        </div>
      </motion.div>

      {/* Owner Details */}

      <div className="right-box col-span-8">
        <div className="mb-3 flex flex-col gap-2 text-right">
          <h2 className="text-2xl font-bold">مشخصات مالک</h2>
          <p>اطلاعات شناسایی و محدوده این مالک</p>
        </div>

        <div className="grid grid-cols-3 grid-rows-3 gap-4">
          {/* Owner ID */}

          <motion.div
            variants={itemVariants}
            className="col-span-3 col-start-1 row-start-1 flex flex-col justify-between rounded-xl bg-surface p-4 font-normal"
          >
            <div className="flex place-self-end items-center gap-2">
              <span className="text-sm">کد مالک</span>
              <TextInitial />
            </div>

            <span className="break-all text-lg">{data.id}</span>
          </motion.div>

          {/* Phone */}

          <InfoCard
            className="col-start-2 row-start-2"
            label="شماره تماس"
            icon={<Phone />}
            value={faNum(data.phone)}
          />

          {/* Secondary Phone */}

          <InfoCard
            className="col-start-1 row-start-2"
            label="شماره تلفن دوم"
            icon={<Phone />}
            value={faNum(data.secondPhoneNumber)}
          />

          {/* Name and Status */}

          <motion.div
            variants={itemVariants}
            className="col-start-3 row-start-2 rounded-xl bg-surface p-4 text-right"
          >
            <div className="flex place-self-end items-center gap-2 font-normal">
              <span className="text-sm">نام مالک</span>
              <UserRound />
            </div>

            <div className="mt-5 flex items-center justify-between">
              <span
                aria-disabled={data.status === 'inactive'}
                aria-invalid={data.status === 'pending'}
                className="inline-flex rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-600 aria-disabled:bg-red-600/10 aria-disabled:text-red-600 aria-invalid:bg-action-warning/10 aria-invalid:text-action-warning"
              >
                {OWNER_STATUS_LABELS[data.status] ?? data.status}
              </span>

              <strong className="block text-xl font-bold">{data.name}</strong>
            </div>
          </motion.div>

          {/* Registration Date */}

          <InfoCard
            className="col-start-1 row-start-3"
            label="تاریخ ثبت"
            icon={<CalendarDays />}
            value={new Date(data.createdAt).toLocaleDateString('fa-IR')}
          />

          {/* National ID */}

          <InfoCard
            className="col-start-2 row-start-3"
            label="شناسه ملی"
            icon={<FingerprintPattern />}
            value={faNum(data.nationalId)}
          />

          {/* Email */}

          <InfoCard
            className="col-start-3 row-start-3"
            label="ایمیل"
            icon={<Mail />}
            value={data.email}
          />

          {/* Descripstion */}

          <motion.div
            variants={itemVariants}
            className='rounded-xl bg-surface p-4 text-right col-span-3 row-start-4'
          >
            <div className="flex place-self-end items-center gap-2 font-normal">
              <span className="text-sm">توضیحات</span>
              <TextAlignEnd />
            </div>
            <strong className="mt-5 flex items-center justify-end gap-2 text-md font-semibold">
              {data.notes}
            </strong>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

// -----------------------------------------------------------------------------
// Reusable Information Card
// -----------------------------------------------------------------------------

interface InfoCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  className?: string;
}

function InfoCard({ label, value, icon, className }: InfoCardProps) {
  return (
    <motion.div
      variants={itemVariants}
      className={`rounded-xl bg-surface p-4 text-right ${className ?? ''}`}
    >
      <div className="flex place-self-end items-center gap-2 font-normal">
        <span className="text-sm">{label}</span>
        {icon}
      </div>

      <strong className="mt-5 flex items-center justify-end gap-2 text-xl font-bold">
        {value}
      </strong>
    </motion.div>
  );
}

// -----------------------------------------------------------------------------
// Owner Parcel Card
// -----------------------------------------------------------------------------

interface OwnerParcelCardProps {
  ownership: OwnershipWithParcelResponseDto;
  compact?: boolean;
  variants?: typeof itemVariants;
}

function OwnerParcelCard({
  ownership,
  compact = false,
  variants,
}: OwnerParcelCardProps) {
  const router = useRouter();
  const { parcel, sharePct } = ownership;

  const handleClick = () => {
    router.push(`/dashboard/parcels/${parcel.id}`);
  };

  return (
    <motion.button
      type="button"
      variants={variants}
      onClick={handleClick}
      className={
        compact
          ? 'h-fit col-span-1 flex cursor-pointer flex-col items-end justify-center gap-1 rounded-xl bg-coal-fixed/70 p-3 transition duration-300 hover:bg-coal-fixed'
          : 'flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl bg-surface p-4 transition duration-300 hover:bg-surface-hover'
      }
    >
      <div
        className={
          compact
            ? 'flex w-full flex-col items-end gap-1'
            : 'flex min-w-0 flex-col gap-3'
        }
      >
        <h3
          className={
            compact
              ? 'text-md font-bold text-white'
              : 'truncate text-right font-semibold'
          }
        >
          {parcel.name}
        </h3>

        <div
          className={
            compact
              ? 'flex items-center gap-1 text-sm text-action-primary'
              : 'flex flex-wrap items-center gap-3'
          }
        >
          <span className={compact ? '' : 'text-sm'}>
            {toPersianNumber(parcel.areaM2)} متر مربع
          </span>
        </div>

        <div
          className={
            compact
              ? 'flex items-center text-sm'
              : 'flex flex-wrap items-center gap-3'
          }
        >
          <span
            className={
              compact
                ? 'font-semibold text-action-primary'
                : 'rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-600'
            }
          >
            {compact
              ? `${faNum(sharePct)}٪`
              : (PARCEL_STATUS_LABELS[parcel.status] ?? parcel.status)}
          </span>

          {!compact && (
            <span className="flex items-center justify-center rounded-lg bg-black-fixed px-3 py-1 text-xs font-medium text-action-primary">
              سهم مالک {faNum(sharePct)}٪
            </span>
          )}
        </div>
      </div>

      {!compact && (
        <div className="flex shrink-0 items-center justify-center rounded-xl bg-black-fixed p-4 text-action-primary">
          <SvgPolygon
            width="50"
            height="50"
            className="fill-action-primary/20 stroke-action-primary stroke-2"
            polygon={toSvgPolygon(parcel.boundary?.geometry)!}
          />
        </div>
      )}
    </motion.button>
  );
}

// -----------------------------------------------------------------------------
// Parcels
// -----------------------------------------------------------------------------

interface ParcelsProps {
  ownerships: OwnershipWithParcelResponseDto[];
  isLoading?: boolean;
  isError?: boolean;
}

function Parcels({
  ownerships,
  isLoading = false,
  isError = false,
}: ParcelsProps) {
  if (isLoading) {
    return (
      <div dir="rtl" role="tabpanel" className="mt-10 flex flex-col gap-4">
        <h2 className="text-2xl font-bold">لیست قطعه های مالک</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-xl bg-surface"
            />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <p dir="rtl" role="alert" className="mt-10 text-center">
        خطا در دریافت قطعه‌های مالک
      </p>
    );
  }

  return (
    <div dir="rtl" role="tabpanel" className="mt-10 flex flex-col gap-2.5">
      <h2 className="text-2xl font-bold">لیست قطعه های مالک</h2>

      <p>قطعه های وابسطه به این مالک</p>

      {ownerships.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">
          هیچ قطعه‌ای برای این مالک ثبت نشده است.
        </p>
      ) : (
        <motion.div
          variants={containerVariants}
          animate="visible"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {ownerships.map((ownership) => (
            <OwnerParcelCard
              key={ownership.parcel.id}
              ownership={ownership}
              variants={itemVariants}
            />
          ))}
        </motion.div>
      )}
    </div>
  );
}
