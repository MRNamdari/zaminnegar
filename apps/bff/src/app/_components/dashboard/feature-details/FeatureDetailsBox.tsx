'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutGrid,
  LayoutPanelLeft,
  LayoutPanelTop,
  Map,
  Pen,
  TextInitial,
  VectorPolygon,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import type {
  BlockDetailResponseDto,
  BlockResponseDto,
  ParcelResponseDto,
  RegionDetailResponseDto,
  UpdateBlockDto,
  UpdateRegionDto,
} from '@zaminnegar/api-client';
import { faNum, toPersianNumber } from '@/app/util';
import { Dialog } from '@/app/_components/Dialog';
import BlocksUpdateForm from '@/app/_components/dashboard/blocks/BlocksUpdateForm';
import RegionsUpdateForm from '@/app/_components/dashboard/regions/RegionsUpdateForm';
import { SvgPolygon } from '@/app/_components/dashboard/SvgPolygon';
import { useUpdateBlockMutation } from '@/app/features/blocks/mutation';
import { useUpdateRegionMutation } from '@/app/features/regions/mutation';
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

interface FeatureGeometryItem {
  id: string;
  name: string;
  areaM2: number;
  status: 'active' | 'inactive';
  boundary?: { geometry: unknown } | null;
}

function FeatureGeometryList({
  items,
  emptyMessage,
  featureType,
}: {
  items: FeatureGeometryItem[];
  emptyMessage: string;
  featureType: 'block' | 'parcel';
}) {
  if (items.length === 0) {
    return (
      <p className="rounded-xl bg-surface p-8 text-center text-text/70">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => {
        const polygon = toSvgPolygon(item.boundary?.geometry);
        const ItemIcon =
          featureType === 'block' ? LayoutPanelLeft : LayoutPanelTop;

        return (
          <article
            key={item.id}
            className="flex items-center justify-between gap-4 rounded-xl bg-surface p-4"
          >
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex min-w-0 items-start gap-2">
                <h3 className="truncate font-semibold">{item.name}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm">{toPersianNumber(item.areaM2)} متر مربع</span>
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${getStatusClassName(item.status)}`}
                >
                  {getStatusLabel(item.status)}
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center justify-center rounded-xl bg-black-fixed p-4 text-action-primary">
              {polygon ? (
                <SvgPolygon
                  polygon={polygon}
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
  );
}

interface BlockDetailsBoxProps {
  data: BlockDetailResponseDto;
  level: 'block';
}

interface RegionDetailsBoxProps {
  data: RegionDetailResponseDto;
  level: 'region';
  blocks: BlockResponseDto[];
  parcels: ParcelResponseDto[];
}

type FeatureTab = 'info' | 'blocks' | 'parcels';

export default function FeatureDetailsBox(
  props: BlockDetailsBoxProps | RegionDetailsBoxProps,
) {
  const { data, level } = props;
  const router = useRouter();
  const queryClient = useQueryClient();
  const updateBlockMutation = useUpdateBlockMutation();
  const updateRegionMutation = useUpdateRegionMutation();
  const [activeTab, setActiveTab] = useState<FeatureTab>('info');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const isRegion = level === 'region';
  const featureName = isRegion ? 'منطقه' : 'بلوک';
  const blocks = 'blocks' in props ? props.blocks : [];
  const parcels = 'parcels' in props ? props.parcels : data.parcels;
  const featurePolygon = toSvgPolygon(data.boundary.geometry);
  const tabs: { id: FeatureTab; label: string; count?: number }[] = [
    { id: 'info', label: `اطلاعات ${featureName}` },
    ...(isRegion
      ? [{ id: 'blocks' as const, label: 'لیست بلوک‌ها', count: blocks.length }]
      : []),
    { id: 'parcels', label: 'لیست قطعه‌ها', count: parcels.length },
  ];

  const tabClassName = (tab: FeatureTab) =>
    `p-4 rounded-xl flex items-center gap-3 cursor-pointer transition duration-300 ${
      activeTab === tab
        ? 'bg-action-secondary text-white'
        : 'bg-surface hover:bg-surface-hover/60'
    }`;

  const invalidateFeatureQueries = async () => {
    const detailQueryKey = isRegion
      ? api.get('/regions/{id}/detail', { path: { id: data.id } }).queryOptions
          .queryKey
      : api.get('/blocks/{id}/detail', { path: { id: data.id } }).queryOptions
          .queryKey;
    const listQueryKey = isRegion
      ? api.get('/regions').queryOptions.queryKey
      : api.get('/blocks').queryOptions.queryKey;

    await Promise.all([
      queryClient.invalidateQueries({ queryKey: listQueryKey }),
      queryClient.invalidateQueries({ queryKey: detailQueryKey }),
      queryClient.invalidateQueries({
        queryKey: ['map-editor', 'features', data.projectId],
      }),
    ]);
  };

  const handleUpdateBlock = async (value: UpdateBlockDto) => {
    if (isRegion) return;

    const result = await updateBlockMutation.mutateAsync({
      id: data.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    await invalidateFeatureQueries();
    setIsEditDialogOpen(false);
    toast.success('بلوک با موفقیت ویرایش شد');
    router.refresh();
  };

  const handleUpdateRegion = async (value: UpdateRegionDto) => {
    if (!isRegion) return;

    const result = await updateRegionMutation.mutateAsync({
      id: data.id,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    await invalidateFeatureQueries();
    setIsEditDialogOpen(false);
    toast.success('منطقه با موفقیت ویرایش شد');
    router.refresh();
  };

  return (
    <div dir="rtl" className="bg-background p-4 rounded-xl">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label={`اطلاعات ${featureName}`}
            className="flex items-center gap-2"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`${level}-${tab.id}-tab`}
                aria-selected={activeTab === tab.id}
                aria-controls={`${level}-${tab.id}-panel`}
                onClick={() => setActiveTab(tab.id)}
                className={tabClassName(tab.id)}
              >
                {tab.id === 'info' ? (
                  isRegion ? (
                    <VectorPolygon />
                  ) : (
                    <LayoutPanelLeft />
                  )
                ) : tab.id === 'blocks' ? (
                  <LayoutPanelLeft />
                ) : (
                  <LayoutPanelTop />
                )}
                <span className="font-normal flex items-center gap-2">
                  {tab.label}
                  {tab.count !== undefined && (
                    <span
                      className={`flex items-center justify-center rounded-lg px-2 py-0.5 text-[12px] font-semibold ${
                        activeTab === tab.id
                          ? 'bg-white/15 text-white'
                          : 'bg-surface-muted-hover/90 text-foreground'
                      }`}
                    >
                      {faNum(tab.count)}
                    </span>
                  )}
                </span>
              </button>
            ))}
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
          <span className="font-normal">ویرایش {featureName}</span>
        </button>
      </div>
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        title={`ویرایش ${featureName}`}
        description={`ویرایش اطلاعات ${featureName} ${data.name}`}
      >
        {isRegion ? (
          <RegionsUpdateForm
            region={data}
            onUpdate={handleUpdateRegion}
            isOpen={isEditDialogOpen}
          />
        ) : (
          <BlocksUpdateForm
            block={data}
            onUpdate={handleUpdateBlock}
            isOpen={isEditDialogOpen}
          />
        )}
      </Dialog>
      <div
        role="tabpanel"
        id={`${level}-info-panel`}
        aria-labelledby={`${level}-info-tab`}
        hidden={activeTab !== 'info'}
        className={
          activeTab === 'info'
            ? 'mt-10 w-full grid grid-cols-12 gap-4'
            : 'hidden'
        }
      >
        <div className="right-box col-span-8">
          <div className="flex flex-col gap-2 mb-3">
            <h2 className="font-bold text-2xl">مشخصات {featureName}</h2>
            <p>اطلاعات شناسایی و محدوده این {featureName}</p>
          </div>
          <div className="grid grid-cols-3 grid-rows-2 gap-4">
            <div className="col-span-3 p-4 rounded-xl bg-surface col-start-1 row-start-1 flex flex-col justify-between font-normal">
              <div className="flex items-center gap-2 font-normal">
                <TextInitial className="stroke-1" />
                <span className="text-sm">شناسه {featureName}</span>
              </div>
              <span className="break-all text-lg">{data.id}</span>
            </div>
            <div className="col-start-1 p-4 rounded-xl bg-surface row-start-2">
              <div className="flex items-center gap-2 font-normal">
                {isRegion ? (
                  <LayoutGrid className="stroke-1" />
                ) : (
                  <VectorPolygon className="stroke-1" />
                )}
                <span className="text-sm">{isRegion ? 'پروژه' : 'منطقه'}</span>
              </div>
              <strong className="mt-5 block font-bold text-xl">
                {isRegion ? data.project.name : data.region.name}
              </strong>
            </div>
            <div className="col-start-3 p-4 rounded-xl bg-surface row-start-2">
              <div className="flex items-center gap-2 font-normal">
                {isRegion ? (
                  <LayoutPanelLeft className="stroke-1" />
                ) : (
                  <LayoutPanelTop className="stroke-1" />
                )}
                <span className="text-sm">
                  {isRegion ? 'تعداد بلوک‌ها' : 'تعداد قطعه‌ها'}
                </span>
              </div>
              <strong className="mt-5 block font-bold text-3xl">
                {isRegion
                  ? `${faNum(blocks.length)} بلوک`
                  : `${faNum(parcels.length)} قطعه`}
              </strong>
            </div>
            {isRegion && (
              <div className="col-start-1 p-4 rounded-xl bg-surface row-start-3">
                <div className="flex items-center gap-2 font-normal">
                  <LayoutPanelTop className="stroke-1" />
                  <span className="text-sm">تعداد قطعه‌ها</span>
                </div>
                <strong className="mt-5 block font-bold text-3xl">
                  {faNum(parcels.length)} قطعه
                </strong>
              </div>
            )}
            <div className="col-start-2 p-4 rounded-xl bg-surface row-start-2">
              <div className="flex items-center gap-2 font-normal">
                {isRegion ? (
                  <VectorPolygon className="stroke-1" />
                ) : (
                  <LayoutPanelLeft className="stroke-1" />
                )}
                <span className="text-sm">نام {featureName}</span>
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
                {isRegion ? <VectorPolygon /> : <LayoutPanelLeft />}
              </span>
              <span className='font-normal text-md text-white'>
                مساحت کل {featureName}
              </span>
            </div>
            <div className="GEOM mx-auto text-action-primary">
              {featurePolygon ? (
                <SvgPolygon
                  polygon={featurePolygon}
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
      {isRegion && (
        <div
          role="tabpanel"
          id={`${level}-blocks-panel`}
          aria-labelledby={`${level}-blocks-tab`}
          hidden={activeTab !== 'blocks'}
          className={
            activeTab === 'blocks' ? 'mt-10 flex flex-col gap-2.5' : 'hidden'
          }
        >
          <h2 className="font-bold text-2xl">لیست بلوک‌های منطقه</h2>
          <p>بلوک‌های وابسته به این منطقه</p>
          <FeatureGeometryList
            items={blocks}
            featureType="block"
            emptyMessage="هنوز بلوکی برای این منطقه ثبت نشده است."
          />
        </div>
      )}
      <div
        role="tabpanel"
        id={`${level}-parcels-panel`}
        aria-labelledby={`${level}-parcels-tab`}
        hidden={activeTab !== 'parcels'}
        className={
          activeTab === 'parcels' ? 'mt-10 flex flex-col gap-2.5' : 'hidden'
        }
      >
        <h2 className="font-bold text-2xl">
          {isRegion ? 'لیست قطعه‌های منطقه' : 'لیست قطعه‌های بلوک'}
        </h2>
        <p>
          {isRegion
            ? 'قطعه‌های وابسته به این منطقه'
            : 'قطعه‌های وابسته به این بلوک'}
        </p>
        <FeatureGeometryList
          items={parcels}
          featureType="parcel"
          emptyMessage={
            isRegion
              ? 'هنوز قطعه‌ای برای این منطقه ثبت نشده است.'
              : 'هنوز قطعه‌ای برای این بلوک ثبت نشده است.'
          }
        />
      </div>
    </div>
  );
}
