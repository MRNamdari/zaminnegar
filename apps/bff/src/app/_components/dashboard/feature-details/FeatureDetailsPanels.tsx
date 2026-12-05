import {
  CalendarDays,
  Fingerprint,
  LayoutGrid,
  LayoutPanelLeft,
  LayoutPanelTop,
  Mail,
  Phone,
  TextInitial,
  UserRound,
  VectorPolygon,
} from 'lucide-react';
import Link from 'next/link';
import type {
  BlockDetailResponseDto,
  BlockResponseDto,
  OwnerResponseDto,
  OwnershipWithParcelResponseDto,
  OwnershipWithOwnerResponseDto,
  ParcelDetailResponseDto,
  ParcelResponseDto,
  RegionDetailResponseDto,
} from '@zaminnegar/api-client';
import { faNum, toPersianNumber } from '@/app/util';
import { SvgPolygon } from '@/app/_components/dashboard/SvgPolygon';
import { easeInOut, motion } from 'motion/react';

export type FeatureLevel = 'region' | 'block' | 'parcel' | 'owner';
export type FeatureTab = 'info' | 'blocks' | 'parcels' | 'owners';

export type FeatureDetailsBoxProps =
  | {
      data: BlockDetailResponseDto;
      level: 'block';
    }
  | {
      data: RegionDetailResponseDto;
      level: 'region';
      blocks: BlockResponseDto[];
      parcels: ParcelResponseDto[];
    }
  | {
      data: ParcelDetailResponseDto;
      level: 'parcel';
    }
  | {
      data: OwnerResponseDto;
      level: 'owner';
      projectName: string;
      parcels: OwnershipWithParcelResponseDto[];
    };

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
    return rings.length > 0
      ? { type: 'Polygon', coordinates: rings }
      : undefined;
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
  sharePct?: number;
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

  const ItemIcon = featureType === 'block' ? LayoutPanelLeft : LayoutPanelTop;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item, index) => {
        const polygon = toSvgPolygon(item.boundary?.geometry);
        const cardContent = (
          <>
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex min-w-0 items-start gap-2">
                <ItemIcon className="shrink-0" size={18} />
                <h3 className="truncate font-semibold">{item.name}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm">
                  {toPersianNumber(item.areaM2)} متر مربع
                </span>
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${getStatusClassName(item.status)}`}
                >
                  {getStatusLabel(item.status)}
                </span>
                {item.sharePct !== undefined && (
                  <span className="rounded-full bg-black-fixed px-3 py-1 text-xs font-medium text-action-primary">
                    سهم مالک: {toPersianNumber(item.sharePct)}٪
                  </span>
                )}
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
          </>
        );
        return (
          <motion.div
            key={item.id}
            initial={{
              opacity: 0,
              scale: 0.95,
            }}
            animate={{
              scale: 1,
              opacity: 1,
            }}
            transition={{
              duration: 0.4,
              ease: easeInOut,
              damping: 20,
              stiffness: 300,
              type: 'spring',
              delay: index * 0.12,
            }}
          >
            <Link
              href={`/${featureType === 'block' ? 'blocks' : 'parcels'}/${item.id}`}
              className="flex items-center justify-between gap-4 rounded-xl bg-surface p-4 text-inherit no-underline transition-colors duration-300 hover:bg-surface-hover/60"
            >
              {cardContent}
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}

function ParcelOwnersList({
  ownerships,
}: {
  ownerships: OwnershipWithOwnerResponseDto[];
}) {
  if (ownerships.length === 0) {
    return (
      <p className="rounded-xl bg-surface p-8 text-center text-text/70">
        هنوز مالکی برای این قطعه ثبت نشده است.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {ownerships.map(({ ownerId, owner, sharePct }, index) => (
        <motion.div
          key={ownerId}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            duration: 0.4,
            ease: easeInOut,
            damping: 20,
            stiffness: 300,
            type: 'spring',
            delay: index * 0.12,
          }}
        >
          <Link
            href={`/owners/${ownerId}`}
            className="flex items-center justify-between gap-4 rounded-xl bg-surface p-4 text-inherit no-underline transition-colors duration-300 hover:bg-surface-hover/60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <UserRound className="shrink-0" size={20} />
              <h3 className="truncate font-semibold">{owner.name}</h3>
            </div>
            <div className="shrink-0 rounded-xl bg-black-fixed px-4 py-2 text-center text-action-primary">
              <span className="block text-xs text-white">درصد سهم</span>
              <strong className="text-lg">{toPersianNumber(sharePct)}٪</strong>
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

export function FeatureTabList({
  level,
  activeTab,
  tabs,
  onSelect,
}: {
  level: FeatureLevel;
  activeTab: FeatureTab;
  tabs: { id: FeatureTab; label: string; count?: number }[];
  onSelect: (tab: FeatureTab) => void;
}) {
  const iconForTab = (tab: FeatureTab) => {
    if (tab === 'blocks') return LayoutPanelLeft;
    if (tab === 'parcels') return LayoutPanelTop;
    if (tab === 'owners') return UserRound;
    if (level === 'owner') return UserRound;
    if (level === 'region') return VectorPolygon;
    return level === 'block' ? LayoutPanelLeft : LayoutPanelTop;
  };

  return (
    <div
      role="tablist"
      aria-label={`اطلاعات ${getFeatureName(level)}`}
      className="flex items-center gap-4"
    >
      {tabs.map((tab) => {
        const TabIcon = iconForTab(tab.id);
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${level}-${tab.id}-tab`}
            aria-selected={isActive}
            aria-controls={`${level}-${tab.id}-panel`}
            onClick={() => onSelect(tab.id)}
            className={`p-4 rounded-xl flex items-center gap-3 cursor-pointer transition duration-300 ${
              isActive
                ? 'bg-action-secondary text-white'
                : 'bg-surface hover:bg-surface-hover/60'
            }`}
          >
            <TabIcon />
            <span className="font-normal flex items-center gap-2">
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={`flex items-center justify-center rounded-lg px-2 py-0.5 text-[12px] font-semibold ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'bg-surface-muted-hover/90 text-foreground'
                  }`}
                >
                  {faNum(tab.count)}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function getFeatureName(level: FeatureLevel) {
  return level === 'region'
    ? 'منطقه'
    : level === 'block'
      ? 'بلوک'
      : level === 'parcel'
        ? 'قطعه'
        : 'مالک';
}

function getOwnerStatusLabel(status: OwnerResponseDto['status']) {
  return status === 'active'
    ? 'فعال'
    : status === 'inactive'
      ? 'غیرفعال'
      : 'در انتظار تأیید';
}

function getOwnerStatusClassName(status: OwnerResponseDto['status']) {
  return status === 'active'
    ? 'bg-green-500/10 text-green-600'
    : status === 'inactive'
      ? 'bg-red-500/10 text-red-600'
      : 'bg-amber-500/10 text-amber-600';
}

function getOwnerTypeLabel(type: OwnerResponseDto['type']) {
  return type === 'representative'
    ? 'نماینده'
    : type === 'heir'
      ? 'وارث'
      : 'مالک';
}

function formatPersianDate(value: Date | string | null | undefined) {
  if (value == null || value === '') return 'ثبت نشده';

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'تاریخ نامعتبر';

  return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(date);
}

function OwnerInfoPanel({
  data,
  projectName,
  activeTab,
  totalOwnedArea,
  parcels,
  onTabChange,
}: {
  data: OwnerResponseDto;
  projectName: string;
  activeTab: FeatureTab;
  totalOwnedArea: number;
  parcels: OwnershipWithParcelResponseDto[];
  onTabChange: (tab: FeatureTab) => void;
}) {
  const fields = [
    { label: 'نام مالک', value: data.name, icon: UserRound },
    { label: 'شناسه ملی', value: data.nationalId, icon: Fingerprint },
    { label: 'شماره تماس', value: data.phone || 'ثبت نشده', icon: Phone },
    { label: 'ایمیل', value: data.email || 'ثبت نشده', icon: Mail },
    { label: 'پروژه', value: projectName, icon: LayoutGrid },
    {
      label: 'تاریخ ثبت',
      value: formatPersianDate(data.createdAt),
      icon: CalendarDays,
    },
  ];

  return (
    <div
      role="tabpanel"
      id="owner-info-panel"
      aria-labelledby="owner-info-tab"
      hidden={activeTab !== 'info'}
      className={
        activeTab === 'info' ? 'mt-10 w-full grid grid-cols-12 gap-4' : 'hidden'
      }
    >
      <motion.div
        key={activeTab}
        initial={{
          opacity: 0,
          scale: 0.95,
        }}
        animate={{
          scale: 1,
          opacity: 1,
        }}
        transition={{
          duration: 0.4,
          ease: easeInOut,
          damping: 20,
          stiffness: 300,
          type: 'spring',
          delay: 0.2,
        }}
        className="right-box col-span-8"
      >
        <div className="flex flex-col gap-2 mb-3">
          <h2 className="font-bold text-2xl">
            مشخصات {getOwnerTypeLabel(data.type)}
          </h2>
          <p>اطلاعات هویتی و ارتباطی مالک و قطعه‌های تحت مالکیت</p>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-3 rounded-xl bg-surface p-4">
            <div className="flex items-center gap-2">
              <TextInitial className="stroke-2" />
              <span className="text-sm">شناسه مالک</span>
            </div>
            <span className="mt-3 block break-all text-lg">{data.id}</span>
          </div>
          {fields.map(({ label, value, icon: FieldIcon }) => (
            <div key={label} className="rounded-xl bg-surface p-4">
              <div className="flex items-center gap-2 font-normal">
                <FieldIcon className="stroke-2" />
                <span className="text-sm">{label}</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <strong className="break-all font-bold text-base">
                  {value}
                </strong>
                {label === 'نام مالک' && (
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${getOwnerStatusClassName(data.status)}`}
                  >
                    {getOwnerStatusLabel(data.status)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </motion.div>
      <div className="left-box col-span-4 h-full">
        <motion.div
          key={activeTab}
          initial={{
            opacity: 0,
            scale: 0.95,
          }}
          animate={{
            scale: 1,
            opacity: 1,
          }}
          transition={{
            duration: 0.4,
            ease: easeInOut,
            damping: 20,
            stiffness: 300,
            type: 'spring',
            delay: 0.2,
          }}
          className="bg-black-fixed p-6 flex flex-col items-start w-full justify-between gap-10 h-full rounded-xl"
        >
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-coal-fixed text-action-primary">
              <UserRound />
            </span>
            <span className="font-normal text-md text-white">
              مساحت کل سهم مالک
            </span>
          </div>
          <div className="mx-auto w-full flex-1 text-action-primary">
            {parcels.length === 0 ? (
              <p className="rounded-xl bg-coal-fixed/60 p-4 text-center text-white/70">
                قطعه‌ای برای این مالک ثبت نشده است.
              </p>
            ) : (
              <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                {parcels.slice(0, 3).map(({ parcel, sharePct }) => (
                  <div
                    key={parcel.id}
                    className="min-w-0 rounded-xl bg-coal-fixed/40 p-4 text-start"
                  >
                    <span className="block truncate text-sm font-semibold text-white">
                      {parcel.name}
                    </span>
                    <strong className="block text-action-primary mt-1">
                      {toPersianNumber((parcel.areaM2 * sharePct) / 100)} متر
                      مربع
                    </strong>
                    <span className="mt-1 block text-xs text-white/70">
                      درصد مالکیت: {toPersianNumber(sharePct)}٪
                    </span>
                  </div>
                ))}
                {parcels.length > 3 && (
                  <button
                    key="view-all-parcels"
                    type="button"
                    onClick={() => onTabChange('parcels')}
                    className="min-w-0 w-fit h-fit m-auto rounded-xl cursor-pointer text-center font-semibold text-action-primary hover:text-action-primary-hover/50"
                  >
                    مشاهده همه
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            <h3 className="text-4xl text-action-primary font-bold">
              {toPersianNumber(totalOwnedArea)}
            </h3>
            <span className="text-white font-normal text-lg">متر مربع</span>
          </div>
      </motion.div>
      </div>
    </div>
  );
}

export function FeatureInfoPanel(
  props: FeatureDetailsBoxProps & {
    activeTab: FeatureTab;
    onTabChange: (tab: FeatureTab) => void;
    blockCount: number;
    parcelCount: number;
    ownerCount: number;
  },
) {
  if (props.level === 'owner') {
    const totalOwnedArea = props.parcels.reduce(
      (total, ownership) =>
        total + (ownership.parcel.areaM2 * ownership.sharePct) / 100,
      0,
    );
    return (
      <OwnerInfoPanel
        data={props.data}
        projectName={props.projectName}
        activeTab={props.activeTab}
        totalOwnedArea={totalOwnedArea}
        parcels={props.parcels}
        onTabChange={props.onTabChange}
      />
    );
  }

  const { data, level, activeTab, blockCount, parcelCount, ownerCount } = props;
  const isRegion = level === 'region';
  const isParcel = level === 'parcel';
  const featureName = getFeatureName(level);
  const featurePolygon = toSvgPolygon(data.boundary?.geometry);

  return (
    <div
      role="tabpanel"
      id={`${level}-info-panel`}
      aria-labelledby={`${level}-info-tab`}
      hidden={activeTab !== 'info'}
      className={
        activeTab === 'info' ? 'mt-10 w-full grid grid-cols-12 gap-4' : 'hidden'
      }
    >
      <motion.div
        key={activeTab}
        initial={{
          opacity: 0,
          scale: 0.95,
        }}
        animate={{
          scale: 1,
          opacity: 1,
        }}
        transition={{
          duration: 0.4,
          ease: easeInOut,
          damping: 20,
          stiffness: 300,
          type: 'spring',
          delay: 0.2,
        }}
        className="right-box flex flex-col justify-between col-span-8"
      >
        <div className="flex flex-col gap-2 mb-3">
          <h2 className="font-bold text-2xl">مشخصات {featureName}</h2>
          <p>اطلاعات شناسایی و محدوده این {featureName}</p>
        </div>
        <div className="grid grid-cols-3 grid-rows-2 gap-4">
          <div className="col-span-3 p-4 rounded-xl bg-surface col-start-1 row-start-1 flex flex-col justify-between font-normal">
            <div className="flex items-center gap-2 font-normal">
              <TextInitial className="stroke-2" />
              <span className="text-sm">شناسه {featureName}</span>
            </div>
            <span className="break-all text-lg">{data.id}</span>
          </div>
          <div className="col-start-1 p-4 rounded-xl bg-surface row-start-2">
            <div className="flex items-center gap-2 font-normal">
              {isRegion ? (
                <LayoutGrid className="stroke-2" />
              ) : (
                <VectorPolygon className="stroke-2" />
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
                <LayoutPanelLeft className="stroke-2" />
              ) : isParcel ? (
                <UserRound className="stroke-2" />
              ) : (
                <LayoutPanelTop className="stroke-2" />
              )}
              <span className="text-sm">
                {isRegion
                  ? 'تعداد بلوک‌ها'
                  : isParcel
                    ? 'تعداد مالکان'
                    : 'تعداد قطعه‌ها'}
              </span>
            </div>
            <strong className="mt-5 block font-bold text-3xl">
              {isRegion
                ? `${faNum(blockCount)} بلوک`
                : isParcel
                  ? `${faNum(ownerCount)} مالک`
                  : `${faNum(parcelCount)} قطعه`}
            </strong>
          </div>
          {isRegion && (
            <div className="col-start-1 col-span-3 p-4 rounded-xl bg-surface row-start-3">
              <div className="flex items-center gap-2 font-normal">
                <LayoutPanelTop className="stroke-2" />
                <span className="text-sm">تعداد قطعه‌ها</span>
              </div>
              <strong className="mt-5 block font-bold text-3xl">
                {faNum(parcelCount)} قطعه
              </strong>
            </div>
          )}
          {isParcel && (
            <div className="col-start-1 col-span-3 p-4 rounded-xl bg-surface row-start-3">
              <div className="flex items-center gap-2 font-normal">
                <LayoutPanelLeft className="stroke-2" />
                <span className="text-sm">نام بلوک</span>
              </div>
              <strong className="mt-5 block font-bold text-xl">
                {'block' in data
                  ? (data.block?.name ?? 'بدون بلوک')
                  : 'بدون بلوک'}
              </strong>
            </div>
          )}
          <div className="col-start-2 p-4 rounded-xl bg-surface row-start-2">
            <div className="flex items-center gap-2 font-normal">
              {isRegion ? (
                <VectorPolygon className="stroke-2" />
              ) : isParcel ? (
                <LayoutPanelTop className="stroke-2" />
              ) : (
                <LayoutPanelLeft className="stroke-2" />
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
      </motion.div>
      <div className="left-box col-span-4 h-full">
        <motion.div
          key={activeTab}
          initial={{
            opacity: 0,
            scale: 0.95,
          }}
          animate={{
            scale: 1,
            opacity: 1,
          }}
          transition={{
            duration: 0.4,
            ease: easeInOut,
            damping: 20,
            stiffness: 300,
            type: 'spring',
            delay: 0.2,
          }}
          className="bg-black-fixed p-6 flex flex-col items-start w-full justify-between gap-10 h-full rounded-xl"
        >
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-coal-fixed text-action-primary">
              {isRegion ? (
                <VectorPolygon />
              ) : isParcel ? (
                <LayoutPanelTop />
              ) : (
                <LayoutPanelLeft />
              )}
            </span>
            <span className="font-normal text-md text-white">
              مساحت کل {featureName}
            </span>
          </div>
          <div className="GEOM mx-auto text-action-primary">
            {featurePolygon ? (
              <SvgPolygon
                polygon={featurePolygon}
                width="150"
                height="150px"
                stroke="currentColor"
                strokeWidth={2}
                fill="color-mix(in srgb, currentColor 20%, transparent)"
              />
            ) : (
              <VectorPolygon
                aria-label={`شکل محدوده ${featureName} در دسترس نیست`}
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
            <span className="text-white font-normal text-lg">متر مربع</span>
          </div>
        </motion.div>
        </div>
      </div>
  );
}

export function FeatureRelatedPanels({
  level,
  activeTab,
  blocks,
  parcels,
  ownerParcels,
  ownerships,
}: {
  level: FeatureLevel;
  activeTab: FeatureTab;
  blocks: BlockResponseDto[];
  parcels: ParcelResponseDto[];
  ownerParcels: OwnershipWithParcelResponseDto[];
  ownerships: OwnershipWithOwnerResponseDto[];
}) {
  const isRegion = level === 'region';
  const isParcel = level === 'parcel';
  const isOwner = level === 'owner';

  return (
    <>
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
          {activeTab === 'blocks' && (
            <>
              <h2 className="font-bold text-2xl">لیست بلوک‌های منطقه</h2>
              <p>بلوک‌های وابسته به این منطقه</p>
              <FeatureGeometryList
                items={blocks}
                featureType="block"
                emptyMessage="هنوز بلوکی برای این منطقه ثبت نشده است."
              />
            </>
          )}
        </div>
      )}
      {(isRegion || level === 'block') && (
        <div
          role="tabpanel"
          id={`${level}-parcels-panel`}
          aria-labelledby={`${level}-parcels-tab`}
          hidden={activeTab !== 'parcels'}
          className={
            activeTab === 'parcels' ? 'mt-10 flex flex-col gap-2.5' : 'hidden'
          }
        >
          {activeTab === 'parcels' && (
            <>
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
            </>
          )}
        </div>
      )}
      {isParcel && (
        <div
          role="tabpanel"
          id={`${level}-owners-panel`}
          aria-labelledby={`${level}-owners-tab`}
          hidden={activeTab !== 'owners'}
          className={
            activeTab === 'owners' ? 'mt-10 flex flex-col gap-2.5' : 'hidden'
          }
        >
          {activeTab === 'owners' && (
            <>
              <h2 className="font-bold text-2xl">مالکان قطعه</h2>
              <p>نام مالکان و درصد سهم هرکدام از این قطعه</p>
              <ParcelOwnersList ownerships={ownerships} />
            </>
          )}
        </div>
      )}
      {isOwner && (
        <div
          role="tabpanel"
          id={`${level}-parcels-panel`}
          aria-labelledby={`${level}-parcels-tab`}
          hidden={activeTab !== 'parcels'}
          className={
            activeTab === 'parcels' ? 'mt-10 flex flex-col gap-2.5' : 'hidden'
          }
        >
          {activeTab === 'parcels' && (
            <>
              <h2 className="font-bold text-2xl">قطعه‌های تحت مالکیت</h2>
              <p>درصد سهم مالک در هر قطعه</p>
              <FeatureGeometryList
                items={ownerParcels.map(({ parcel, sharePct }) => ({
                  id: parcel.id,
                  name: parcel.name,
                  areaM2: parcel.areaM2,
                  status: parcel.status,
                  boundary: parcel.boundary,
                  sharePct,
                }))}
                featureType="parcel"
                emptyMessage="برای این مالک هنوز قطعه‌ای ثبت نشده است."
              />
            </>
          )}
        </div>
      )}
    </>
  );
}
