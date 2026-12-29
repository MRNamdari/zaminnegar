'use client';

import {
  LayoutPanelLeft,
  LayoutPanelTop,
  ListChevronsDownUp,
  LucideVectorPolygon,
  TextAlignEnd,
  TextInitial,
} from 'lucide-react';
import { EditFeatureButton } from '../feature-details/EditFeatureButton';
import { TabsFeature } from '../feature-details/TabsFeature';
import {
  BlockDetailResponseDto,
  BlockResponseDto,
  ParcelResponseDto,
  UpdateBlockDto,
} from '@zaminnegar/api-client';
import { SvgPolygon, toSvgPolygon } from '../SvgPolygon';
import { faNum, toPersianNumber } from '@/app/util';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Dialog } from '../../Dialog';
import BlocksUpdateForm from './BlocksUpdateForm';
import { toast } from 'react-toastify';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/app/_lib/api.client';
import { motion } from 'motion/react';
import { containerVariants, itemVariants } from '../../animation-variants';
import { useUpdateBlockMutation } from '@/app/features/blocks/mutation';

interface BlockDetailsProps {
  id: string;
}

const map = new Map([
  ['active', 'فعال'],
  ['inactive', 'غیر فعال'],
]);

export function BlockDetails({ id }: BlockDetailsProps) {
  const queryClient = useQueryClient();
  const blockQuery = useQuery(
    api.get('/blocks/{id}/detail', { path: { id } }).queryOptions,
  );
  const parcelsQuery = useQuery(
    api.get('/blocks/{id}/parcels', { path: { id } }).queryOptions,
  );

  const { data } = blockQuery;
  const { data: parcels = [] } = parcelsQuery;

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<BlockResponseDto>();
  const mutateBlock = useUpdateBlockMutation();
  if (!data) return <p>خطا در دریافت اطلاعات !</p>;

  const handleEditRegion = (region: BlockResponseDto) => {
    setSelectedBlock(region);
    setIsEditDialogOpen(true);
  };

  const handleUpdateBlock = async (value: UpdateBlockDto) => {
    if (!selectedBlock) return;

    const result = await mutateBlock.mutateAsync({
      id: selectedBlock.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    queryClient.invalidateQueries({
      queryKey: api.get('/blocks/{id}/detail', { path: { id } }).queryKey,
    });
    setIsEditDialogOpen(false);
    setSelectedBlock(undefined);
    toast.success('بلوک با موفقیت ویرایش شد');
  };
  return (
    <>
      <TabsFeature
        editButton={
          <EditFeatureButton
            onClick={() => handleEditRegion(data)}
            label="ویرایش بلوک"
          />
        }
        items={[
          {
            label: 'قطعه ها',
            icon: LayoutPanelLeft,
            badge: data.parcels.length,
          },
          { label: 'جزئیات بلوک', icon: LayoutPanelTop },
        ]}
      >
        {[<Parcels parcels={parcels} />, <GeneralInfo data={data} />]}
      </TabsFeature>
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setSelectedBlock(undefined);
        }}
        title="ویرایش بلوک"
        description={`ویرایش اطلاعات بلوک ${selectedBlock?.name ?? ''}`}
      >
        <BlocksUpdateForm
          block={selectedBlock}
          onUpdate={handleUpdateBlock}
          isOpen={isEditDialogOpen}
        />
      </Dialog>
    </>
  );
}

function GeneralInfo({ data }: { data: BlockDetailResponseDto }) {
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
              مساحت کل بلوک
            </span>
            <span className="p-2 rounded-lg bg-coal-fixed text-action-primary">
              <LayoutPanelLeft />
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
          <h2 className="font-bold text-2xl">مشخصات بلوک</h2>
          <p>اطلاعات شناسایی و محدوده این بلوک</p>
        </div>

        <div className="grid grid-cols-3 grid-rows-2 gap-4">
          <motion.div
            variants={itemVariants}
            className="col-span-3 p-4 rounded-xl bg-surface col-start-1 row-start-1 flex flex-col justify-between font-normal"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">کد بلوک</span>
              <TextInitial />
            </div>

            <span className="break-all text-lg">{data.id}</span>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-3 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">نام بلوک</span>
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
            className="col-start-2 p-4 rounded-xl bg-surface row-start-2 text-right"
          >
            <div className="flex items-center gap-2 font-normal place-self-end">
              <span className="text-sm">منطقه</span>
              <LucideVectorPolygon />
            </div>

            <strong className="mt-5 flex items-center justify-end gap-2 font-bold text-xl">
              {data.region.name}
            </strong>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="col-start-1 p-4 rounded-xl bg-surface row-start-2 text-right"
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
            className="col-span-full p-4 rounded-xl bg-surface row-start-3 text-right"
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

function Parcels({ parcels }: { parcels: ParcelResponseDto[] }) {
  const router = useRouter();
  return (
    <div dir="rtl" role="tabpanel" className="mt-10 flex flex-col gap-2.5">
      <h2 className="font-bold text-2xl">لیست قطعه های بلوک</h2>

      <p>قطعه های وابسطه به این بلوک</p>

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
