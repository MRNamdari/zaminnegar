'use client';

import {
  LayoutGrid,
  LayoutPanelLeft,
  LayoutPanelTop,
  ListChevronsDownUp,
  MapPin,
  TextInitial,
  UserRound,
  VectorPolygon,
} from 'lucide-react';
import { EditFeatureButton } from '../feature-details/EditFeatureButton';
import { TabsFeature } from '../feature-details/TabsFeature';
import {
  ParcelResponseDto,
  UpdateParcelDto,
  ParcelDetailResponseDto,
  OwnershipWithOwnerResponseDto,
} from '@zaminnegar/api-client';
import { SvgPolygon, toSvgPolygon } from '../SvgPolygon';
import { faNum, toPersianNumber } from '@/app/util';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Dialog } from '../../Dialog';
import ParcelsUpdateForm from './ParcelsUpdateForm';
import { toast } from 'react-toastify';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/app/_lib/api.client';
import { motion } from 'motion/react';
import { containerVariants, itemVariants } from '../../animation-variants';
import { useUpdateParcelMutation } from '@/app/features/parcels/mutation';
import { ParcelOwnershipShare } from './ParcelOwnershipEditor';
import { saveParcelOwnerships } from './parcel-ownership-actions';

interface ParcelDetailsProp {
  id: string;
}

const map = new Map([
  ['active', 'فعال'],
  ['inactive', 'غیر فعال'],
]);

export function ParcleDetails({ id }: ParcelDetailsProp) {
  const queryClient = useQueryClient();
  const parcelQuery = useQuery(
    api.get('/parcels/{id}/detail', { path: { id } }).queryOptions,
  );
  const ownersQuery = useQuery(
    api.get('/parcels/{id}/owners', { path: { id } }).queryOptions,
  );

  const { data } = parcelQuery;
  const { data: ownerships = [] } = ownersQuery;
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedParcel, setSelectedParcel] = useState<ParcelResponseDto>();
  const [editStep, setEditStep] = useState<0 | 1>(0);
  const mutateParcel = useUpdateParcelMutation();
  if (!data) return <p>خطا در دریافت اطلاعات !</p>;
  const handleEditParcel = (parcel: ParcelResponseDto) => {
    setSelectedParcel(parcel);
    setEditStep(0);
    setIsEditDialogOpen(true);
  };
  const handleUpdateParcel = async (
    value: UpdateParcelDto,
    ownerships: ParcelOwnershipShare[],
    initialOwnerships: ParcelOwnershipShare[],
  ) => {
    if (!selectedParcel) return;

    try {
      const result = await mutateParcel.mutateAsync({
        id: selectedParcel.id,
        value,
      });
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      try {
        await saveParcelOwnerships(
          selectedParcel.id,
          initialOwnerships,
          ownerships,
        );
      } catch (error) {
        console.error('خطا در ذخیره مالکین قطعه:', error);
        await invalidateParcelQueries(selectedParcel.id);
        setIsEditDialogOpen(false);
        setSelectedParcel(undefined);
        toast.error(
          `اطلاعات قطعه ذخیره شد، اما بروزرسانی مالکین کامل نشد${
            error instanceof Error ? `: ${error.message}` : '.'
          }`,
        );
        return;
      }

      await invalidateParcelQueries(selectedParcel.id);
      setIsEditDialogOpen(false);
      setSelectedParcel(undefined);
      toast.success('اطلاعات قطعه و مالکین با موفقیت ویرایش شد');
    } catch (error) {
      console.error('خطا در ویرایش قطعه:', error);
      toast.error(
        error instanceof Error ? error.message : 'ویرایش قطعه ناموفق بود.',
      );
    }
  };
  const invalidateParcelQueries = async (parcelId: string) => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: api.get('/parcels/{id}/detail', { path: { id } }).queryKey,
      }),
      queryClient.invalidateQueries({
        queryKey: api.get('/owners').queryOptions.queryKey,
        refetchType: 'all',
      }),
      queryClient.invalidateQueries({
        queryKey: api.get('/parcels/{id}/owners', {
          path: { id: parcelId },
        }).queryOptions.queryKey,
      }),
    ]);
  };
  return (
    <>
      <TabsFeature
        editButton={
          <EditFeatureButton
            onClick={() => handleEditParcel(data)}
            label="ویرایش قطعه"
          />
        }
        items={[
          {
            label: 'مالکان قطعه',
            icon: LayoutPanelLeft,
            badge: data.ownershipsCount,
          },
          { label: 'جزئیات قطعه', icon: VectorPolygon },
        ]}
      >
        {[<Owners ownership={ownerships} />, <GeneralInfo data={data} />]}
      </TabsFeature>
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) {
            setSelectedParcel(undefined);
            setEditStep(0);
          }
        }}
        title={editStep === 0 ? 'مشخصات قطعه' : 'مالکان قطعه'}
        description={
          editStep === 0
            ? 'اطلاعات اولیه قطعه جدید را وارد کنید.'
            : 'اختصاص مالک اختیاری است؛ مالکان و درصد سهم هرکدام را مشخص کنید.'
        }
        className="sm:max-w-3xl"
      >
        <ParcelsUpdateForm
          parcel={selectedParcel}
          onUpdate={handleUpdateParcel}
          onStepChange={setEditStep}
          isOpen={isEditDialogOpen}
          isSubmitting={mutateParcel.isPending}
        />
      </Dialog>
    </>
  );
}

function GeneralInfo({ data }: { data: ParcelDetailResponseDto }) {

  const copyLocationNeshan = () => {
    toast.success('موقعیت مکانی کپی شد.');
    navigator.clipboard.writeText(`https://neshan.org/maps/@${data.location.coordinates[1]},${data.location.coordinates[0]},19z`)
  }

  const copyLocationGoogleMap = () => {
    toast.success('موقعیت مکانی کپی شد.');
    navigator.clipboard.writeText(`https://www.google.com/maps?q=${data.location.coordinates[1]},${data.location.coordinates[0]}`)
  }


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
              مساحت کل قطعه
            </span>
            <span className="p-2 rounded-lg bg-coal-fixed text-action-primary">
              <LayoutPanelTop />
            </span>
          </div>

          <div className="GEOM mx-auto text-action-primary">
            <SvgPolygon
              width="200"
              height="200"
              className="fill-action-primary/20 stroke-action-primary stroke-2"
              polygon={toSvgPolygon(data.boundary?.geometry)!}
            />
          </div>

          <div className="flex items-center gap-4 place-self-center">
            <span className="text-white font-normal text-lg">متر مربع</span>
            <h3 className="text-4xl text-action-primary font-bold">
              {toPersianNumber(data.areaM2)}
            </h3>
          </div>
        </div>
      </motion.div>
      <div className="right-box col-span-8">
        <div className="flex flex-col gap-2 mb-3 text-right">
          <h2 className="font-bold text-2xl">مشخصات قطعه</h2>
          <p>اطلاعات شناسایی و محدوده این قطعه</p>
        </div>

        <div className="grid grid-cols-3 grid-rows-2 gap-4">
          <motion.div
            variants={itemVariants}
            className="col-span-3 p-4 rounded-xl bg-surface col-start-1 row-start-1 flex flex-col justify-between font-normal"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">کد قطعه</span>
              <TextInitial />
            </div>

            <span className="break-all text-lg">{data.id}</span>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">تعداد مالکان</span>
              <UserRound />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              <span>مالک</span>
              {faNum(data.ownershipsCount)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-2 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">نام قطعه</span>
              <ListChevronsDownUp />
            </div>

            <div className="flex items-center justify-between mt-5">
              <span
                aria-disabled={data.status === 'inactive'}
                className="inline-flex rounded-full px-3 py-1 text-xs font-medium bg-green-500/10 text-green-600 aria-disabled:bg-red-600/10 aria-disabled:text-red-600"
              >
                {map.get(data.status)}
              </span>
              <strong className="block font-bold text-xl">{data.name}</strong>
            </div>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-3 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">منطقه</span>
              <VectorPolygon />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {data.project.name}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-3 p-4 rounded-xl bg-surface row-start-3 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">نام بلوک</span>
              <LayoutPanelLeft />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {data.block?.name}
            </strong>
          </motion.div>

          <motion.button
            variants={itemVariants}
            onClick={copyLocationGoogleMap}
            className="neu neu-depth-xs neu-surface-surface neu-interactive col-start-2 p-4 rounded-xl bg-surface row-start-3 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">موقعیت مکانی</span>
              <MapPin />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              گوگل مپ
            </strong>
          </motion.button>

          <motion.button
            variants={itemVariants}
            onClick={copyLocationNeshan}
            className="neu neu-depth-xs neu-surface-surface neu-interactive col-start-1 p-4 rounded-xl bg-surface row-start-3 text-right cursor-pointer"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">موقعیت مکانی</span>
              <MapPin />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              نشان
            </strong>
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

function Owners({ ownership }: { ownership: OwnershipWithOwnerResponseDto[] }) {
  const router = useRouter();
  return (
    <div dir="rtl" role="tabpanel" className="mt-10 flex flex-col gap-2.5">
      <h2 className="font-bold text-2xl">مالکان قطعه</h2>

      <p>نام مالکان و درصد سهم هرکدام در این قطعه</p>

      <motion.div
        variants={containerVariants}
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {/* owenrs */}
        {ownership.map((ownership) => (
          <motion.button
            variants={itemVariants}
            key={ownership.ownerId}
            onClick={() =>
              router.push(`/dashboard/owners/${ownership.ownerId}`)
            }
            className="flex items-center justify-between gap-4 rounded-xl bg-surface hover:bg-surface-hover transition duration-300 cursor-pointer p-4"
          >
            <div className="flex min-w-0 w-full items-center justify-between">
              <h3 className="truncate font-semibold text-right">
                {ownership.owner.name}
              </h3>
              <div className="flex shrink-0 font-normal flex-col items-center justify-center gap-2 rounded-xl bg-black-fixed px-4 py-2">
                <div className="text-white">درصد سهم</div>
                <div className="text-action-primary font-medium text-lg">
                  {faNum(ownership.sharePct)}٪
                </div>
              </div>
            </div>
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
}
