'use client';

import {
  LayoutGrid,
  LayoutPanelLeft,
  LayoutPanelTop,
  ListChevronsDownUp,
  TextAlignEnd,
  TextInitial,
  VectorPolygon,
  VectorPolygonIcon,
} from 'lucide-react';
import { EditFeatureButton } from '../feature-details/EditFeatureButton';
import { TabsFeature } from '../feature-details/TabsFeature';
import {
  BlockResponseDto,
  ParcelResponseDto,
  RegionDetailResponseDto,
  RegionResponseDto,
  UpdateRegionDto,
} from '@zaminnegar/api-client';
import { SvgPolygon, toSvgPolygon } from '../SvgPolygon';
import { faNum, toPersianNumber } from '@/app/util';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Dialog } from '../../Dialog';
import RegionsUpdateForm from './RegionsUpdateForm';
import { useUpdateRegionMutation } from '@/app/features/regions/mutation';
import { toast } from 'react-toastify';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/app/_lib/api.client';
import { motion } from 'motion/react';
import { containerVariants, itemVariants } from '../../animation-variants';

interface RegionDetailsProps {
  id: string;
}

const map = new Map([
  ['active', 'فعال'],
  ['inactive', 'غیر فعال'],
]);

export function RegionDetails({ id }: RegionDetailsProps) {
  const queryClient = useQueryClient();
  const regionQuery = useQuery(
    api.get('/regions/{id}/detail', { path: { id } }).queryOptions,
  );
  const blocksQuery = useQuery(
    api.get('/regions/{id}/blocks', { path: { id } }).queryOptions,
  );
  const parcelsQuery = useQuery(
    api.get('/regions/{id}/parcels', { path: { id } }).queryOptions,
  );

  const { data } = regionQuery;

  const { data: blocks = [] } = blocksQuery;
  const { data: parcels = [] } = parcelsQuery;

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<RegionResponseDto>();
  const mutateRegion = useUpdateRegionMutation();
  if (!data) return <p>خطا در دریافت اطلاعات !</p>;

  const handleEditRegion = (region: RegionResponseDto) => {
    setSelectedRegion(region);
    setIsEditDialogOpen(true);
  };

  const handleUpdateRegion = async (value: UpdateRegionDto) => {
    if (!selectedRegion) return;

    const result = await mutateRegion.mutateAsync({
      id: selectedRegion.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    queryClient.invalidateQueries({
      queryKey: api.get('/regions/{id}/detail', { path: { id } }).queryKey,
    });
    setIsEditDialogOpen(false);
    setSelectedRegion(undefined);
    toast.success('منطقه با موفقیت ویرایش شد');
  };
  return (
    <>
      <TabsFeature
        editButton={
          <EditFeatureButton
            onClick={() => handleEditRegion(data)}
            label="ویرایش منطقه"
          />
        }
        items={[
          {
            label: 'قطعه ها',
            icon: LayoutPanelLeft,
            badge: data.parcels.length,
          },
          { label: 'بلوک ها', icon: LayoutPanelTop, badge: data.blocks.length },
          { label: 'جزئیات منطقه', icon: VectorPolygon },
        ]}
      >
        {[
          <Parcels parcels={parcels} />,
          <Blocks blocks={blocks} />,
          <GeneralInfo data={data} />,
        ]}
      </TabsFeature>
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setSelectedRegion(undefined);
        }}
        title="ویرایش منطقه"
        description={`ویرایش اطلاعات منطقه ${selectedRegion?.name ?? ''}`}
      >
        <RegionsUpdateForm
          region={selectedRegion}
          onUpdate={handleUpdateRegion}
          isOpen={isEditDialogOpen}
        />
      </Dialog>
    </>
  );
}

function GeneralInfo({ data }: { data: RegionDetailResponseDto }) {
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
              مساحت کل منطقه
            </span>
            <span className="p-2 rounded-lg bg-coal-fixed text-action-primary">
              <VectorPolygonIcon />
            </span>
          </div>

          <div className="GEOM mx-auto text-action-primary">
            <SvgPolygon
              width="200"
              height="200"
              className="fill-action-primary/20 stroke-action-primary stroke-2"
              polygon={toSvgPolygon(data.boundary.geometry)!}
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
          <h2 className="font-bold text-2xl">مشخصات منطقه</h2>
          <p>اطلاعات شناسایی و محدوده این منطقه</p>
        </div>

        <div className="grid grid-cols-4 grid-rows-2 gap-4">
          <motion.div
            variants={itemVariants}
            className="col-span-4 p-4 rounded-xl bg-surface col-start-1 row-start-1 flex flex-col justify-between font-normal"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">کد منطقه</span>
              <TextInitial />
            </div>

            <span className="break-all text-lg">{data.id}</span>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">تعداد بلوک</span>
              <LayoutPanelLeft />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              <span>بلوک</span>
              {faNum(data.blocks.length)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-2 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">نام منطقه</span>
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
              <span className="text-sm">پروژه</span>
              <LayoutGrid />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {data.project.name}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-4 col-span-full p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">تعداد قطعه ها</span>
              <LayoutPanelLeft />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl text-right w-full">
              <span>قطعه</span>
              {faNum(data.parcels.length)}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 col-span-full p-4 rounded-xl bg-surface row-start-3 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">توضیحات</span>
              <TextAlignEnd />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-semibold text-md text-right w-full">
              {data.description}
            </strong>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

function Blocks({ blocks }: { blocks: BlockResponseDto[] }) {
  const router = useRouter();
  return (
    <div dir="rtl" role="tabpanel" className="mt-10 flex flex-col gap-2.5">
      <h2 className="font-bold text-2xl">لیست بلوک های منطقه</h2>

      <p>بلوک های وابسطه به این منطقه</p>

      <motion.div
        variants={containerVariants}
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {/* Parcel 1 */}
        {blocks.map((block) => (
          <motion.button
            variants={itemVariants}
            key={block.id}
            onClick={() => router.push(`/dashboard/blocks/${block.id}`)}
            className="flex items-center justify-between gap-4 rounded-xl bg-surface hover:bg-surface-hover transition duration-300 cursor-pointer p-4"
          >
            <div className="flex min-w-0 flex-col gap-3">
              <h3 className="truncate font-semibold text-right">
                {block.name}
              </h3>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm">
                  {toPersianNumber(block.areaM2)} متر مربع
                </span>

                <span className="inline-flex rounded-full px-3 py-1 text-xs font-medium bg-green-500/10 text-green-600">
                  {map.get(block.status)}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-center rounded-xl bg-black-fixed p-4 text-action-primary">
              <SvgPolygon
                width="50"
                height="50"
                className="fill-action-primary/20 stroke-action-primary stroke-2"
                polygon={toSvgPolygon(block.boundary?.geometry)!}
              />
            </div>
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
}

function Parcels({ parcels }: { parcels: ParcelResponseDto[] }) {
  const router = useRouter();
  return (
    <div dir="rtl" role="tabpanel" className="mt-10 flex flex-col gap-2.5">
      <h2 className="font-bold text-2xl">لیست قطعه های منطقه</h2>

      <p>قطعه های وابسطه به این منطقه</p>

      <motion.div
        variants={containerVariants}
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {/* Parcel 1 */}
        {parcels.map((parcel) => (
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
