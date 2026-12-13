'use client';

import {
  CalendarDays,
  FingerprintPattern,
  LayoutPanelLeft,
  Mail,
  Phone,
  TextInitial,
  UserRound,
  VectorPolygon,
} from 'lucide-react';
import { EditFeatureButton } from '../feature-details/EditFeatureButton';
import { TabsFeature } from '../feature-details/TabsFeature';
import {
  OwnerResponseDto,
  OwnershipWithParcelResponseDto,
  UpdateOwnerDto,
} from '@zaminnegar/api-client';
import { SvgPolygon, toSvgPolygon } from '../SvgPolygon';
import { faNum, toPersianNumber } from '@/app/util';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Dialog } from '../../Dialog';
import OwnersUpdateForm from './owners-forms/OwnersUpdateForm';
import { toast } from 'react-toastify';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/app/_lib/api.client';
import { motion } from 'motion/react';
import { containerVariants, itemVariants } from '../../animation-variants';
import { useUpdateOwnerMutation } from '@/app/features/owners/mutation';
import { OwnerParcelShare } from './owners-forms/OwnerParcelsStep';
import { fromSafePromise } from 'neverthrow';
import { saveOwnerParcelShares } from './owner-parcel-actions';

interface OwnerDetailsProps {
  id: string;
}

const map = new Map([
  ['active', 'فعال'],
  ['inactive', 'غیر فعال'],
  ['pending', 'در انتظار تایید'],
]);

export function OwnerDetails({ id }: OwnerDetailsProps) {
  const queryClient = useQueryClient();
  const ownerQuery = useQuery(
    api.get('/owners/{id}', { path: { id } }).queryOptions,
  );
  const parcelsQuery = useQuery(
    api.get('/owners/{id}/parcels', { path: { id } }).queryOptions,
  );

  const { data } = ownerQuery;
  const { data: ownerships = [] } = parcelsQuery;
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState<OwnerResponseDto>();
  const [editStep, setEditStep] = useState<0 | 1>(0);
  const mutateOwner = useUpdateOwnerMutation();
  if (!data) return <p>خطا در دریافت اطلاعات !</p>;

  const handleEditOwner = (owner: OwnerResponseDto) => {
    setSelectedOwner(owner);
    setEditStep(0);
    setIsEditDialogOpen(true);
  };
  const handleUpdateOwner = async (
    value: UpdateOwnerDto,
    shares: OwnerParcelShare[],
    initialShares: OwnerParcelShare[],
  ) => {
    if (!selectedOwner) return;

    try {
      const res = await fromSafePromise(
        mutateOwner.mutateAsync({
          id: selectedOwner.id,
          value,
        }),
      );

      if (res.isErr() || !res.value?.success) {
        console.error(
          'خطا در ویرایش مالک:',
          res.isErr() ? res.error : res.value,
        );
        toast.error(
          res.isErr()
            ? 'ویرایش مالک با خطا مواجه شد'
            : (res.value?.message ?? 'ویرایش مالک با خطا مواجه شد'),
        );
        return;
      }

      try {
        await saveOwnerParcelShares(selectedOwner.id, initialShares, shares);
      } catch (error) {
        console.error('خطا در ذخیره سهم قطعه‌های مالک:', error);
        await invalidateOwnerAndParcelQueries();
        setIsEditDialogOpen(false);
        setSelectedOwner(undefined);
        setEditStep(0);
        toast.error(
          `اطلاعات مالک ذخیره شد، اما بروزرسانی قطعه‌ها کامل نشد${
            error instanceof Error ? `: ${error.message}` : '.'
          }`,
        );
        return;
      }

      await invalidateOwnerAndParcelQueries();
      setIsEditDialogOpen(false);
      setSelectedOwner(undefined);
      setEditStep(0);
      toast.success('اطلاعات مالک و قطعه‌های او با موفقیت ویرایش شد');
    } catch (error) {
      console.error('خطا در ویرایش مالک:', error);
      toast.error(
        error instanceof Error ? error.message : 'ویرایش مالک با خطا مواجه شد',
      );
    }
  };

  const invalidateOwnerAndParcelQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: api.get('/owners/{id}', { path: { id } }).queryKey,
      }),
      queryClient.invalidateQueries({
        queryKey: api.get('/parcels').queryOptions.queryKey,
      }),
      // General parcels list
      queryClient.invalidateQueries({
        queryKey: api.get('/owners/{id}/parcels', { path: { id } }).queryOptions
          .queryKey,
      }),
    ]);
  };
  return (
    <>
      <TabsFeature
        editButton={
          <EditFeatureButton
            onClick={() => handleEditOwner(data)}
            label="ویرایش مالک"
          />
        }
        items={[
          {
            label: 'قطعه های مالک',
            icon: LayoutPanelLeft,
            badge: data.parcelsCount,
          },
          { label: 'جزئیات مالک', icon: VectorPolygon },
        ]}
      >
        {[
          <Parcels ownerships={ownerships} />,
          <GeneralInfo data={data} ownerships={ownerships} />,
        ]}
      </TabsFeature>
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) {
            setSelectedOwner(undefined);
            setEditStep(0);
          }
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
          isSubmitting={mutateOwner.isPending}
          onStepChange={setEditStep}
        />
      </Dialog>
    </>
  );
}

function GeneralInfo({
  data,
  ownerships,
}: {
  data: OwnerResponseDto;
  ownerships: OwnershipWithParcelResponseDto[];
}) {
  const router = useRouter();
  return (
    <motion.div
      animate="visible"
      role="tabpanel"
      className="mt-10 w-full grid grid-cols-12 gap-4"
    >
      {/* Area */}
      <motion.div
        variants={itemVariants}
        className="left-box col-span-4 h-full"
      >
        <div className="bg-black-fixed p-6 flex flex-col items-start w-full justify-between gap-10 h-full rounded-xl">
          <div className="flex items-center gap-2 place-self-end">
            <span className="font-normal text-md text-white">
              مساحت کل سهم مالک
            </span>
            <span className="p-2 rounded-lg bg-coal-fixed text-action-primary">
              <UserRound />
            </span>
          </div>

          <div className="w-full h-full grid grid-cols-2 gap-2 grid-rows-2">
            {ownerships.length > 4 ? (
              <>
                <button className="col-span-1 col-start-1 row-start-2 cursor-pointer flex items-center justify-center p-3 rounded-xl bg-coal-fixed/70 hover:bg-coal-fixed transition duration-300">
                  <h4 dir="rtl" className="font-semibold text-action-primary">
                    مشاهده همه...
                  </h4>
                </button>
                {ownerships.slice(0, 3).map(({ parcel, sharePct }) => (
                  <button
                    onClick={() =>
                      router.push(`/dashboard/parcels/${parcel.id}`)
                    }
                    className="col-span-1 cursor-pointer flex flex-col items-end gap-1 justify-center p-3 rounded-xl bg-coal-fixed/70 hover:bg-coal-fixed transition duration-300"
                  >
                    <h4 className="font-bold text-md text-white">
                      {parcel.name}
                    </h4>
                    <div className="font-normal text-sm text-action-primary flex items-center gap-1">
                      <span>متر مربع</span>
                      {toPersianNumber(parcel.areaM2)}
                    </div>
                    <div className="font-normal text-sm flex items-center gap-1">
                      <span className="flex items-center">
                        <span className="font-semibold text-action-primary pr-0.5">
                          {faNum(sharePct)}٪{' '}
                        </span>{' '}
                        <span className="text-white">:درصد مالکیت</span>
                      </span>
                    </div>
                  </button>
                ))}
              </>
            ) : (
              ownerships.map(({ parcel, sharePct }) => (
                <button className="col-span-1 cursor-pointer flex flex-col items-end gap-1 justify-center p-3 rounded-xl bg-coal-fixed/70 hover:bg-coal-fixed transition duration-300">
                  <h4 className="font-bold text-md text-white">{parcel.name}</h4>
                  <div className="font-normal text-sm text-action-primary flex items-center gap-1">
                    <span>متر مربع</span>
                    {toPersianNumber(parcel.areaM2)}
                  </div>
                  <div className="font-normal text-sm flex items-center gap-1">
                    <span className="flex items-center">
                      <span className="font-semibold text-action-primary pr-0.5">
                        {faNum(sharePct)}٪{' '}
                      </span>{' '}
                      <span className="text-white">:درصد مالکیت</span>
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="flex items-center gap-4 place-self-center">
            <span className="text-white font-normal text-lg">متر مربع</span>
            <h3 className="text-4xl text-action-primary font-bold">
              {toPersianNumber(data.totalArea)}
            </h3>
          </div>
        </div>
      </motion.div>
      <div className="right-box col-span-8">
        <div className="flex flex-col gap-2 mb-3 text-right">
          <h2 className="font-bold text-2xl">مشخصات مالک</h2>
          <p>اطلاعات شناسایی و محدوده این مالک</p>
        </div>

        <div className="grid grid-cols-3 grid-rows-2 gap-4">
          <motion.div
            variants={itemVariants}
            className="col-span-3 p-4 rounded-xl bg-surface col-start-1 row-start-1 flex flex-col justify-between font-normal"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">کد مالک</span>
              <TextInitial />
            </div>
            {data.id}
            <span className="break-all text-lg"></span>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-2 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">شماره تماس</span>
              <Phone />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {faNum(data.phone)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">شماره تلفن دوم</span>
              <Phone />
            </div>

            <div className="flex items-center justify-end mt-5">
              <strong className="block font-bold text-xl">
                {faNum(data.phone)}
              </strong>
            </div>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-3 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">نام مالک</span>
              <UserRound />
            </div>

            <div className="flex items-center justify-between mt-5">
              <span
                aria-disabled={data.status === 'inactive'}
                aria-invalid={data.status === 'pending'}
                className="inline-flex rounded-full px-3 py-1 text-xs font-medium bg-green-500/10 text-green-600 aria-disabled:bg-red-600/10 aria-disabled:text-red-600 aria-invalid:text-action-warning aria-invalid:bg-action-warning/10"
              >
                {map.get(data.status)}
              </span>
              <strong className="block font-bold text-xl">{data.name}</strong>
            </div>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 p-4 rounded-xl bg-surface row-start-3 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">تاریخ ثبت</span>
              <CalendarDays />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {new Date(data.createdAt).toLocaleDateString('fa-IR')}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-2 p-4 rounded-xl bg-surface row-start-3 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">شناسه ملی</span>
              <FingerprintPattern />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {faNum(data.nationalId)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-3 p-4 rounded-xl bg-surface row-start-3 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">ایمیل</span>
              <Mail />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {data.email}
            </strong>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

function Parcels({
  ownerships,
}: {
  ownerships: OwnershipWithParcelResponseDto[];
}) {
  const router = useRouter();
  return (
    <div dir="rtl" role="tabpanel" className="mt-10 flex flex-col gap-2.5">
      <h2 className="font-bold text-2xl">لیست قطعه های مالک</h2>

      <p>قطعه های وابسطه به این مالک</p>

      <motion.div
        variants={containerVariants}
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {/* Parcel 1 */}
        {ownerships.map(({ parcel, sharePct }) => (
          <motion.button
            variants={itemVariants}
            key={parcel.id}
            onClick={() => router.push(`/dashboard/parcels/${parcel.id}`)}
            className="flex items-center justify-between gap-4 rounded-xl bg-surface hover:bg-surface-hover transition duration-300 cursor-pointer p-4"
          >
            <div className="flex min-w-0 flex-col gap-3">
              <h3 className="truncate font-semibold text-right">
                {parcel.name}
              </h3>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm">
                  {toPersianNumber(parcel.areaM2)} متر مربع
                </span>

                <span className="inline-flex rounded-full px-3 py-1 text-xs font-medium bg-green-500/10 text-green-600">
                  {map.get(parcel.status)}
                </span>

                <span className="bg-black-fixed px-3 py-1 rounded-lg flex items-center text-xs font-medium justify-center text-action-primary">
                  سهم مالک {faNum(sharePct) + '٪'}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-center rounded-xl bg-black-fixed p-4 text-action-primary">
              <SvgPolygon
                width="50"
                height="50"
                className="fill-action-primary/20 stroke-action-primary stroke-2"
                polygon={toSvgPolygon(parcel.boundary?.geometry)!}
              />
            </div>
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
}
