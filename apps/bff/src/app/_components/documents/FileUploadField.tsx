'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { AlertCircle, FileText, Trash2, UploadCloud } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useDropzone, type Accept, type FileRejection } from 'react-dropzone';
import { faNum } from '@/app/util';
import { Dialog } from '../Dialog';
import CompletingInfoDocumentsForm from './CompletingInfoDocumentsForm';

const DEFAULT_MAX_FILE_SIZE = 10 * 1024 * 1024;

interface FileUploadFieldProps {
  eyebrow?: string;
  title: string;
  description: string;
  acceptedFormats: string;
  accept: Accept;
  files: File[];
  onFilesChange: Dispatch<SetStateAction<File[]>>;
  icon?: LucideIcon;
  maxFileSize?: number;
}

function formatFileSize(size: number): string {
  return size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} مگابایت`
    : `${Math.max(1, Math.round(size / 1024))} کیلوبایت`;
}

function rejectionMessage(
  rejection: FileRejection,
  maxFileSize: number,
): string {
  if (rejection.errors.some((error) => error.code === 'file-too-large')) {
    const maxSizeInMb = Math.floor(maxFileSize / (1024 * 1024));
    return `حجم «${rejection.file.name}» بیشتر از ${maxSizeInMb} مگابایت است.`;
  }
  return `قالب فایل «${rejection.file.name}» پشتیبانی نمی‌شود.`;
}

export default function FileUploadField({
  eyebrow,
  title,
  description,
  acceptedFormats,
  accept,
  files,
  onFilesChange,
  icon: Icon = FileText,
  maxFileSize = DEFAULT_MAX_FILE_SIZE,
}: FileUploadFieldProps) {

  const [rejectionMessages, setRejectionMessages] = useState<string[]>([]);
  const [completingDoc, setCompletingDoc] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { getRootProps, getInputProps, open, isDragActive } = useDropzone({
    accept,
    maxSize: maxFileSize,
    multiple: true,
    noClick: true,
    onDrop: (acceptedFiles, rejections) => {
      if (acceptedFiles.length > 0) {
        onFilesChange((currentFiles) => [...currentFiles, ...acceptedFiles]);
        setSelectedFile(acceptedFiles[0]);
        setCompletingDoc(true);
      }
      setRejectionMessages(
        rejections.map((rejection) =>
          rejectionMessage(rejection, maxFileSize),
      ),
    );
  },
});

const openCompletingDoc = (file: File) => {
  setSelectedFile(file);
  setCompletingDoc(true)
}

  return (
    <section className="flex min-w-0 flex-col rounded-2xl p-4 text-right shadow-sm sm:p-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          {eyebrow && (
            <span className="text-xs font-medium text-text/60">{eyebrow}</span>
          )}
          <h2 className="text-lg font-bold text-foreground">{title}</h2>
          <p className="mt-1 text-sm leading-5 text-text/70">{description}</p>
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-action-primary/20 text-foreground">
          <Icon size={22} strokeWidth={1.8} />
        </span>
      </header>

      <div
        {...getRootProps({
          className: `mt-3 flex min-h-30 flex-1 flex-col items-center justify-center rounded-2xl border border-dashed bg-background px-4 py-3 text-center transition-colors ${
            isDragActive
              ? 'border-action-primary bg-action-primary/10'
              : 'border-border-strong bg-surface'
          }`,
        })}
      >
        <input {...getInputProps()} />
        <span className="flex size-12 items-center justify-center rounded-2xl bg-action-primary/20 text-foreground">
          <UploadCloud size={24} strokeWidth={1.8} />
        </span>
        <p className="mt-2.5 font-semibold text-foreground">
          {isDragActive
            ? 'فایل‌ها را اینجا رها کنید'
            : 'فایل را بکشید و اینجا رها کنید'}
        </p>
        <span className="my-1.5 text-xs text-text/45">یا</span>
        <button
          type="button"
          onClick={open}
          className="rounded-xl cursor-pointer bg-black-fixed px-5 py-2 text-sm font-semibold text-white transition hover:bg-coal-fixed"
        >
          انتخاب از دستگاه
        </button>
        <p className="mt-2.5 text-xs leading-5 text-text/60">
          {acceptedFormats} · حداکثر{' '}
          {Math.floor(maxFileSize / (1024 * 1024))} مگابایت برای هر فایل
        </p>
      </div>

      {rejectionMessages.length > 0 && (
        <ul
          className="mt-3 space-y-1 text-right text-xs text-action-error"
          role="alert"
        >
          {rejectionMessages.map((message, index) => (
            <li
              key={`${message}-${index}`}
              className="flex items-center gap-1.5"
            >
              <AlertCircle size={14} />
              {message}
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <ul className="mt-3 space-y-2" aria-label={`فایل‌های ${title}`}>
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.lastModified}-${index}`}
              className="flex min-w-0 cursor-pointer items-center gap-2 rounded-xl bg-surface px-3 py-2"
              dir="rtl"
              onClick={() => openCompletingDoc(file)}
            >
              <FileText
                size={17}
                className="shrink-0 text-foreground-secondary"
              />
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                {file.name}
                <span dir='rtl' className="mr-2 text-xs text-text/60">
                  {faNum(formatFileSize(file.size))}
                </span>
              </span>
              <button
                type="button"
                aria-label={`حذف ${file.name}`}
                onClick={(event) => {
                  event.stopPropagation();
                  onFilesChange((currentFiles) =>
                    currentFiles.filter((_, fileIndex) => fileIndex !== index),
                  );
                }}
                className="shrink-0 cursor-pointer rounded-lg p-2 text-text/60 transition hover:bg-action-error/10 hover:text-action-error"
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={completingDoc}
        onOpenChange={setCompletingDoc}
        title='تکمیل اطلاعات مدرک'
        description='لطفا اطلاعات مدرک آپلود شده را تکمیل کنید'
      >
        <CompletingInfoDocumentsForm file={selectedFile} />
      </Dialog>
    </section>
  );
}
