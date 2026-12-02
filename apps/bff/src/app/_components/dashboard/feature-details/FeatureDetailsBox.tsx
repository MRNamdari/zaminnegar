'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  BookOpenText,
  LayoutPanelLeft,
  LayoutPanelTop,
  ListChevronsDownUp,
  Map,
  Pen,
  TextInitial,
  VectorPolygon,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import type {
  BlockDetailResponseDto,
  UpdateBlockDto,
} from '@zaminnegar/api-client';
import { faNum, toPersianNumber } from '@/app/util';
import { Dialog } from '@/app/_components/Dialog';
import BlocksUpdateForm from '@/app/_components/dashboard/blocks/BlocksUpdateForm';
import { SvgPolygon } from '@/app/_components/dashboard/SvgPolygon';
import { useUpdateBlockMutation } from '@/app/features/blocks/mutation';
import { api } from '@/app/_lib/api.client';

type SvgPolygonData = Parameters<typeof SvgPolygon>[0]['polygon'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toSvgPolygon(geometry: unknown): SvgPolygonData | undefined {
  if (
    !isRecord(geometry) ||
    !Array.isArray(geometry.coordinates) ||
    (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')
  ) {
    return undefined;
  }

  const toRing = (ring: unknown): [number, number][] | undefined => {
    if (!Array.isArray(ring)) return undefined;

    const positions: [number, number][] = [];
    for (const position of ring) {
      if (
        !Array.isArray(position) ||
        typeof position[0] !== 'number' ||
        typeof position[1] !== 'number'
      ) {
        return undefined;
      }
      positions.push([position[0], position[1]]);
    }

    return positions.length > 0 ? positions : undefined;
  };

  if (geometry.type === 'Polygon') {
    const rings: [number, number][][] = [];
    for (const ring of geometry.coordinates) {
      const positions = toRing(ring);
      if (!positions) return undefined;
      rings.push(positions);
    }
    return rings.length > 0 ? { type: 'Polygon', coordinates: rings } : undefined;
  }

  const polygons: [number, number][][][] = [];
  for (const polygon of geometry.coordinates) {
    if (!Array.isArray(polygon)) return undefined;

    const rings: [number, number][][] = [];
    for (const ring of polygon) {
      const positions = toRing(ring);
      if (!positions) return undefined;
      rings.push(positions);
    }
    if (rings.length === 0) return undefined;
    polygons.push(rings);
  }

  return polygons.length > 0
    ? { type: 'MultiPolygon', coordinates: polygons }
    : undefined;
}

function getStatusLabel(status: 'active' | 'inactive') {
  return status === 'active' ? 'فعال' : 'غیرفعال';
}

function getStatusClassName(status: 'active' | 'inactive') {
  return status === 'active'
    ? 'bg-green-500/10 text-green-600'
    : 'bg-red-500/10 text-red-600';
}

interface FeatureDetailsBoxProps {
  data: BlockDetailResponseDto;
}

export default function FeatureDetailsBox({ data }: FeatureDetailsBoxProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const updateBlockMutation = useUpdateBlockMutation();
  const [activeTab, setActiveTab] = useState<'info' | 'parcels'>('info');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const blockPolygon = toSvgPolygon(data.boundary.geometry);

  const tabClassName = (tab: 'info' | 'parcels') =>
    `p-4 rounded-xl flex items-center gap-3 cursor-pointer transition duration-300 ${
      activeTab === tab
        ? 'bg-action-secondary text-white'
        : 'bg-surface hover:bg-surface-hover/60'
    }`;

  const handleUpdateBlock = async (value: UpdateBlockDto) => {
    const result = await updateBlockMutation.mutateAsync({
      id: data.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: api.get('/blocks').queryOptions.queryKey,
      }),
      queryClient.invalidateQueries({
        queryKey: api.get('/blocks/{id}/detail', {
          path: { id: data.id },
        }).queryOptions.queryKey,
      }),
      queryClient.invalidateQueries({
        queryKey: ['map-editor', 'features', data.projectId],
      }),
    ]);
    setIsEditDialogOpen(false);
    toast.success('بلوک با موفقیت ویرایش شد');
    router.refresh();
  };

  return (
    <div dir="rtl" className="bg-background p-4 rounded-xl">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="اطلاعات بلوک"
            className="flex items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              id="block-info-tab"
              aria-selected={activeTab === 'info'}
              aria-controls="block-info-panel"
              onClick={() => setActiveTab('info')}
              className={tabClassName('info')}
            >
              <BookOpenText />
              <span className="font-normal">اطلاعات بلوک</span>
            </button>
            <button
              type="button"
              role="tab"
              id="block-parcels-tab"
              aria-selected={activeTab === 'parcels'}
              aria-controls="block-parcels-panel"
              onClick={() => setActiveTab('parcels')}
              className={tabClassName('parcels')}
            >
              <LayoutPanelTop />
              <span className="font-normal flex items-center gap-2">
                لیست قطعه ها
                <span
                  className={`flex items-center justify-center rounded-lg px-2 py-0.5 text-[12px] font-semibold ${
                    activeTab === 'parcels'
                      ? 'bg-white/15 text-white'
                      : 'bg-surface-muted-hover/90 text-foreground'
                  }`}
                >
                  {faNum(data.parcels.length)}
                </span>
              </span>
            </button>
          </div>
          <button
            type="button"
            onClick={() =>
              router.push(`/map?select=${encodeURIComponent(data.id)}`)
            }
            className="p-4 rounded-xl flex items-center gap-3 cursor-pointer bg-surface hover:bg-surface-hover/60 transition duration-300"
          >
            <Map />
            <span className="font-normal">رفتن به نقشه</span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => setIsEditDialogOpen(true)}
          className="flex items-center gap-2 p-4 rounded-xl bg-action-primary cursor-pointer text-black-fixed"
        >
          <Pen size={18} />
          <span className="font-normal">ویرایش بلوک</span>
        </button>
      </div>
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        title="ویرایش بلوک"
        description={`ویرایش اطلاعات بلوک ${data.name}`}
      >
        <BlocksUpdateForm
          block={data}
          onUpdate={handleUpdateBlock}
          isOpen={isEditDialogOpen}
        />
      </Dialog>
      <div
        role="tabpanel"
        id="block-info-panel"
        aria-labelledby="block-info-tab"
        hidden={activeTab !== 'info'}
        className={
          activeTab === 'info'
            ? 'mt-10 w-full grid grid-cols-12 gap-4'
            : 'hidden'
        }
      >
        <div className="right-box col-span-8">
          <div className="flex flex-col gap-2 mb-3">
            <h2 className="font-bold text-2xl">مشخصات بلوک</h2>
            <p>اطلاعات شناسایی و محدوده این بلوک</p>
          </div>
          <div className="grid grid-cols-3 grid-rows-2 gap-4">
            <div className="col-span-3 p-4 rounded-xl bg-surface col-start-1 row-start-1 flex flex-col justify-between font-normal">
              <div className="flex items-center gap-2 font-normal">
                <TextInitial className="stroke-1" />
                <span className="text-sm">کد بلوک</span>
              </div>
              <span className="break-all text-lg">{data.id}</span>
            </div>
            <div className="col-start-1 p-4 rounded-xl bg-surface row-start-2">
              <div className="flex items-center gap-2 font-normal">
                <VectorPolygon className="stroke-1" />
                <span className="text-sm">منطقه</span>
              </div>
              <strong className="mt-5 block font-bold text-xl">
                {data.region.name}
              </strong>
            </div>
            <div className="col-start-3 p-4 rounded-xl bg-surface row-start-2">
              <div className="flex items-center gap-2 font-normal">
                <LayoutPanelTop className="stroke-1" />
                <span className="text-sm">تعداد قطعات</span>
              </div>
              <strong className="mt-5 block font-bold text-3xl">
                {faNum(data.parcels.length)} قطعه
              </strong>
            </div>
            <div className="col-start-2 p-4 rounded-xl bg-surface row-start-2">
              <div className="flex items-center gap-2 font-normal">
                <ListChevronsDownUp className="stroke-1" />
                <span className="text-sm">نام بلوک</span>
              </div>
              <div className="flex items-center justify-between mt-5">
                <strong className="block font-bold text-xl">{data.name}</strong>
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${getStatusClassName(data.status)}`}
                >
                  {getStatusLabel(data.status)}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="left-box col-span-4 h-full">
          <div className="bg-black-fixed p-6 flex flex-col items-start w-full justify-between gap-10 h-full rounded-xl">
            <div className='flex items-center gap-2'>
              <span className='p-2 rounded-lg bg-coal-fixed text-action-primary'>
                <LayoutPanelLeft/>
              </span>
              <span className='font-normal text-md text-white'>مساحت کل بلوک</span>
            </div>
            <div className="GEOM mx-auto text-action-primary">
              {blockPolygon ? (
                <SvgPolygon
                  polygon={blockPolygon}
                  width="240px"
                  height="112px"
                  stroke="currentColor"
                  strokeWidth={2}
                  fill="color-mix(in srgb, currentColor 20%, transparent)"
                />
              ) : (
                <VectorPolygon
                  aria-label="شکل محدوده بلوک در دسترس نیست"
                  className="text-action-primary"
                  size={96}
                  strokeWidth={1}
                />
              )}
            </div>
            <div className="flex items-center gap-4">
              <h3 className="text-4xl text-action-primary font-bold">
                {toPersianNumber(data.areaM2)}
              </h3>
              <span className='text-white font-normal text-lg'>متر مربع</span>
            </div>
          </div>
        </div>
      </div>
      <div
        role="tabpanel"
        id="block-parcels-panel"
        aria-labelledby="block-parcels-tab"
        hidden={activeTab !== 'parcels'}
        className={
          activeTab === 'parcels' ? 'mt-10 flex flex-col gap-2.5' : 'hidden'
        }
      >
        <h2 className="font-bold text-2xl">لیست قطعه‌های بلوک</h2>
        <p>قطعه‌های وابسته به این بلوک</p>
        {data.parcels.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.parcels.map((parcel) => {
              const parcelPolygon = toSvgPolygon(parcel.boundary?.geometry);

              return (
                <article
                  key={parcel.id}
                  className="flex items-center justify-between gap-4 rounded-xl bg-surface p-4"
                >
                  <div className="flex min-w-0 flex-col gap-3">
                    <div>
                      <h3 className="truncate font-semibold">{parcel.name}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-sm">
                        {faNum(parcel.areaM2)} متر مربع
                      </span>
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${getStatusClassName(parcel.status)}`}
                      >
                        {getStatusLabel(parcel.status)}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center justify-center rounded-xl bg-black-fixed p-4 text-action-primary">
                    {parcelPolygon ? (
                      <SvgPolygon
                        polygon={parcelPolygon}
                        width="48px"
                        height="48px"
                        stroke="currentColor"
                        strokeWidth={2}
                        fill="color-mix(in srgb, currentColor 20%, transparent)"
                      />
                    ) : (
                      <VectorPolygon aria-hidden="true" size={48} />
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl bg-surface p-8 text-center text-text/70">
            هنوز قطعه‌ای برای این بلوک ثبت نشده است.
          </p>
        )}
      </div>
    </div>
  );
}
