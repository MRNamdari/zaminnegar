import { faNum } from '@/app/util';
import { Check, ShieldCheck } from 'lucide-react';

const steps = [
  { title: 'بارگذاری مدارک', detail: 'اسناد و نقشه‌ها' },
  { title: 'اطلاعات ملک', detail: 'مشخصات پایه' },
  { title: 'موقعیت و محدوده', detail: 'بررسی روی نقشه' },
  { title: 'مالکین', detail: 'ثبت اطلاعات' },
  { title: 'بازبینی و ثبت', detail: 'تأیید نهایی' },
];

const currentStep = 3;

export default function RegistrationSteps() {
  const progress = (currentStep / steps.length) * 100;

  return (
    <aside
      dir="rtl"
      className="flex flex-col rounded-2xl bg-black-fixed p-4 text-white sm:p-5"
    >
      <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h1 className="text-base font-bold">مراحل ثبت ملک</h1>
          <p className="mt-1 text-xs text-white/55">
            تکمیل اطلاعات در ۵ مرحله
          </p>
        </div>
        <span className="rounded-xl bg-action-primary/15 px-3 py-2 text-sm font-bold text-action-primary">
          {progress.toLocaleString('fa-IR', { maximumFractionDigits: 0 })}٪
        </span>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-action-primary transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{ width: `${progress}%` }}
          role="progressbar"
          aria-label="پیشرفت مراحل ثبت ملک"
          aria-valuemin={0}
          aria-valuemax={steps.length}
          aria-valuenow={currentStep}
        />
      </div>

      <nav className="mt-4" aria-label="مراحل ثبت ملک">
        <ol className="space-y-1">
          {steps.map((step, index) => {
            const active = index + 1 === currentStep;
            const completed = index + 1 < currentStep;
            return (
              <li
                key={step.title}
                aria-current={active ? 'step' : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${
                  active
                    ? 'bg-coal-fixed'
                    : completed
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : 'text-white/65'
                }`}
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold ${
                    completed
                      ? 'bg-emerald-500 text-white'
                      : active
                        ? 'bg-action-primary text-black-fixed'
                        : 'border border-white/15 bg-white/5 text-white/70'
                  }`}
                >
                  {completed ? (
                    <Check size={18} aria-hidden="true" />
                  ) : (
                    faNum(String(index + 1).padStart(2, '0'))
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    {step.title}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-white/45">
                    {step.detail}
                  </span>
                </span>
                {active && (
                  <span className="size-2 rounded-full bg-action-primary" />
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="mt-4 rounded-xl border border-white/10 bg-white/3 p-3 lg:mt-auto">
        <div className="flex items-center gap-2 text-sm font-semibold text-action-primary">
          <ShieldCheck size={17} />
          نگهداری امن اطلاعات
        </div>
        <p className="mt-2 text-xs leading-6 text-white/55">
          فایل‌های شما برای بررسی کارشناسی استفاده می‌شوند.
        </p>
      </div>
    </aside>
  );
}
