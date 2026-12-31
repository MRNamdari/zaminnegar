'use client';

import { toast } from 'react-toastify';

export default function TrackingCode({ value }: { value: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success('کد پیگیری کپی شد.');
    } catch {
      toast.error('کپی کد پیگیری انجام نشد.');
    }
  };

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <button
        dir="ltr"
        className="neu neu-surface-surface neu-interactive rounded-xl cursor-pointer px-2 py-1 font-mono font-semibold tracking-wider"
        onClick={(event) => {
          event.stopPropagation();
          void copy();
        }}
      >
        {value}
      </button>
    </span>
  );
}
