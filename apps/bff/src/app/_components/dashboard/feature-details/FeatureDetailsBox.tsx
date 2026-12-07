'use client';

import { useState } from 'react';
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
import { TabsFeature } from './TabsFeature';
import { EditFeatureButton } from './EditFeatureButton';

export default function FeatureDetailsBox() {
  const [activeTab, setActiveTab] = useState<'info' | 'parcels'>('info');

  const tabClassName = (tab: 'info' | 'parcels') =>
    `p-4 rounded-xl flex items-center gap-3 cursor-pointer transition duration-300 ${
      activeTab === tab
        ? 'bg-action-secondary text-white'
        : 'bg-surface hover:bg-surface-hover/60'
    }`;

  return (
    <div dir="rtl" className="bg-background p-4 rounded-xl">
      <TabsFeature
      editButton={<EditFeatureButton label='Block'/>}
        items={[
          { icon: LayoutPanelLeft, label: 'Block Details' },
          { icon: LayoutPanelTop, label: "Block's Parcels", badge: 5 },
        ]}
      >
        {[<div>Hiiii!</div>, <div>Byeee!</div>]}
      </TabsFeature>

      {/* Block Information */}
      <div
        role="tabpanel"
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

              <span className="break-all text-lg">BLK-1001</span>
            </div>

            <div className="col-start-1 p-4 rounded-xl bg-surface row-start-2">
              <div className="flex items-center gap-2 font-normal">
                <VectorPolygon className="stroke-1" />
                <span className="text-sm">منطقه</span>
              </div>

              <strong className="mt-5 block font-bold text-xl">
                منطقه شمالی
              </strong>
            </div>

            <div className="col-start-3 p-4 rounded-xl bg-surface row-start-2">
              <div className="flex items-center gap-2 font-normal">
                <LayoutPanelTop className="stroke-1" />
                <span className="text-sm">تعداد قطعات</span>
              </div>

              <strong className="mt-5 block font-bold text-3xl">۳ قطعه</strong>
            </div>

            <div className="col-start-2 p-4 rounded-xl bg-surface row-start-2">
              <div className="flex items-center gap-2 font-normal">
                <ListChevronsDownUp className="stroke-1" />
                <span className="text-sm">نام بلوک</span>
              </div>

              <div className="flex items-center justify-between mt-5">
                <strong className="block font-bold text-xl">
                  بلوک شماره یک
                </strong>

                <span className="inline-flex rounded-full px-3 py-1 text-xs font-medium bg-green-500/10 text-green-600">
                  فعال
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Area */}
        <div className="left-box col-span-4 h-full">
          <div className="bg-black-fixed p-6 flex flex-col items-start w-full justify-between gap-10 h-full rounded-xl">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-lg bg-coal-fixed text-action-primary">
                <LayoutPanelLeft />
              </span>

              <span className="font-normal text-md text-white">
                مساحت کل بلوک
              </span>
            </div>

            <div className="GEOM mx-auto text-action-primary">
              <VectorPolygon
                aria-label="شکل محدوده بلوک"
                size={96}
                strokeWidth={1}
              />
            </div>

            <div className="flex items-center gap-4">
              <h3 className="text-4xl text-action-primary font-bold">۱۲,۵۰۰</h3>

              <span className="text-white font-normal text-lg">متر مربع</span>
            </div>
          </div>
        </div>
      </div>

      {/* Parcels List */}
      <div
        role="tabpanel"
        hidden={activeTab !== 'parcels'}
        className={
          activeTab === 'parcels' ? 'mt-10 flex flex-col gap-2.5' : 'hidden'
        }
      >
        <h2 className="font-bold text-2xl">لیست قطعه‌های بلوک</h2>

        <p>قطعه‌های وابسته به این بلوک</p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {/* Parcel 1 */}
          <article className="flex items-center justify-between gap-4 rounded-xl bg-surface p-4">
            <div className="flex min-w-0 flex-col gap-3">
              <h3 className="truncate font-semibold">قطعه شماره یک</h3>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm">۴,۵۰۰ متر مربع</span>

                <span className="inline-flex rounded-full px-3 py-1 text-xs font-medium bg-green-500/10 text-green-600">
                  فعال
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-center rounded-xl bg-black-fixed p-4 text-action-primary">
              <VectorPolygon size={48} strokeWidth={1} />
            </div>
          </article>

          {/* Parcel 2 */}
          <article className="flex items-center justify-between gap-4 rounded-xl bg-surface p-4">
            <div className="flex min-w-0 flex-col gap-3">
              <h3 className="truncate font-semibold">قطعه شماره دو</h3>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm">۳,۰۰۰ متر مربع</span>

                <span className="inline-flex rounded-full px-3 py-1 text-xs font-medium bg-red-500/10 text-red-600">
                  غیرفعال
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-center rounded-xl bg-black-fixed p-4 text-action-primary">
              <VectorPolygon size={48} strokeWidth={1} />
            </div>
          </article>

          {/* Parcel 3 */}
          <article className="flex items-center justify-between gap-4 rounded-xl bg-surface p-4">
            <div className="flex min-w-0 flex-col gap-3">
              <h3 className="truncate font-semibold">قطعه شماره سه</h3>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm">۵,۰۰۰ متر مربع</span>

                <span className="inline-flex rounded-full px-3 py-1 text-xs font-medium bg-green-500/10 text-green-600">
                  فعال
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-center rounded-xl bg-black-fixed p-4 text-action-primary">
              <VectorPolygon size={48} strokeWidth={1} />
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
