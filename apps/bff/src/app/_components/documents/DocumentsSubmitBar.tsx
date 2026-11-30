import { ArrowLeft, CheckCircle2, FileText } from 'lucide-react';

interface DocumentsSubmitBarProps {
  fileCount: number;
  canContinue: boolean;
  onContinue: () => void;
}

export default function DocumentsSubmitBar({
  fileCount,
  canContinue,
  onContinue,
}: DocumentsSubmitBarProps) {
  return (
    <footer className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-2xl bg-background p-4 sm:flex-row sm:items-center sm:px-5">
      <button
        type="button"
        disabled={!canContinue}
        onClick={onContinue}
        className="inline-flex min-h-11 items-center justify-center gap-3 rounded-xl bg-black-fixed px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-coal-fixed disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ArrowLeft size={18} />
        ادامه و ثبت اطلاعات
      </button>
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-action-primary/20 text-foreground-secondary">
          {canContinue ? <CheckCircle2 size={19} /> : <FileText size={19} />}
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">
            هر دو فایل برای ادامه الزامی است
          </p>
          <p className="mt-1 text-xs text-text/65">
            {fileCount} فایل انتخاب شده · در این مرحله اطلاعات فقط در کنسول
            نمایش داده می‌شود.
          </p>
        </div>
      </div>
    </footer>
  );
}
