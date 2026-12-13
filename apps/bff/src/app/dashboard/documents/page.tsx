'use client';

import { useState } from 'react';
import { FileText, MapPinned } from 'lucide-react';
import type { Accept } from 'react-dropzone';
import DocumentsSubmitBar from '@/app/_components/documents/DocumentsSubmitBar';
import FileUploadField from '@/app/_components/documents/FileUploadField';
import RegistrationSteps from '@/app/_components/documents/RegistrationSteps';

const deedAccept: Accept = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
};

const mapAccept: Accept = {
  'application/zip': ['.zip'],
  'application/x-zip-compressed': ['.zip'],
  'application/pdf': ['.pdf'],
  'application/vnd.google-earth.kml+xml': ['.kml'],
  'text/xml': ['.kml'],
  'application/vnd.google-earth.kmz': ['.kmz'],
  'application/vnd.google-earth.kmz+xml': ['.kmz'],
};

export default function DocumentsPage() {
  const [deedFiles, setDeedFiles] = useState<File[]>([]);
  const [mapFiles, setMapFiles] = useState<File[]>([]);
  const canContinue = deedFiles.length > 0 && mapFiles.length > 0;

  const handleContinue = () => {
    console.log('فایل‌های بارگذاری‌شده برای ثبت ملک:', {
      سند_مالکیت: deedFiles,
      نقشه_مختصات: mapFiles,
    });
  };

  return (
    <div dir="ltr" className="min-h-full bg-surface p-3 sm:p-4">
      <div className="mx-auto grid min-h-[calc(100dvh-10rem)] max-w-[1600px] grid-cols-1 gap-3 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)]">
        <RegistrationSteps />

        <main dir="rtl" className="flex min-w-0 flex-col gap-3">
          <header className="rounded-2xl bg-background px-5 py-4 sm:px-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-text/60">
                  مرحله ۱ از ۵
                </p>
                <h2 className="mt-1 text-xl font-bold text-foreground">
                  اسناد و فایل‌های ملک
                </h2>
                <p className="mt-1 text-sm leading-5 text-text/70">
                  برای شروع، فایل سند مالکیت و نقشه مختصات‌دار را بارگذاری کنید.
                </p>
              </div>
              <span
                dir="ltr"
                className="rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-text/70"
              >
                01 / 05
              </span>
            </div>
            <div className="mt-4 border-b border-border" />
          </header>

          <div className="grid grid-cols-1 gap-3 xl:flex-1 xl:grid-cols-2">
            <FileUploadField
              eyebrow="مدرک اول"
              title="سند مالکیت"
              description="تصویر خوانا یا نسخه PDF سند رسمی ملک"
              acceptedFormats="PDF، JPG، PNG"
              accept={deedAccept}
              icon={FileText}
              files={deedFiles}
              onFilesChange={setDeedFiles}
            />
            <FileUploadField
              eyebrow="مدرک دوم"
              title="نقشه UTM یا فایل محدوده"
              description="نقشه مختصات‌دار برای تشخیص دقیق مرزهای ملک"
              acceptedFormats="ZIP، PDF، KML، KMZ"
              accept={mapAccept}
              icon={MapPinned}
              files={mapFiles}
              onFilesChange={setMapFiles}
            />
          </div>

          <DocumentsSubmitBar
            fileCount={deedFiles.length + mapFiles.length}
            canContinue={canContinue}
            onContinue={handleContinue}
          />
        </main>
      </div>
    </div>
  );
}
