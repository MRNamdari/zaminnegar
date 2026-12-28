import { faNum } from '@/app/util';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type PaginatorProps = {
  total: number;
  page: number;
  limit: number;
  itemLabel: string;
  onPageChange: (page: number) => void;
};

export function Paginator({
  total,
  page,
  limit,
  itemLabel,
  onPageChange,
}: PaginatorProps) {
  const pageCount = Math.ceil(total / limit);

  const hasPreviousPage = page > 1;
  const hasNextPage = page < pageCount;

  return (
    <div className="flex items-center justify-between gap-4 mt-8 select-none">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Next page"
          onClick={() => onPageChange(page + 1)}
          disabled={!hasNextPage}
          className="rounded-full neu neu-raised neu-surface-surface neu-interactive neu-depth-[1px] p-2 disabled:neu-inset disabled:cursor-not-allowed"
        >
          <ChevronLeft />
        </button>

        <span className="text-sm">
          صفحه {faNum(page)} از {faNum(Math.max(1, pageCount))}
        </span>
        <button
          type="button"
          aria-label="Previous page"
          onClick={() => onPageChange(page - 1)}
          disabled={!hasPreviousPage}
          className="rounded-full neu neu-raised neu-surface-surface neu-interactive neu-depth-[1px] p-2 disabled:neu-inset disabled:cursor-not-allowed"
        >
          <ChevronRight />
        </button>
      </div>
      <span
        dir="rtl"
        className="text-base py-1.5 pt-2 px-4 rounded-lg neu neu-inset neu-depth-[1px] neu-surface-surface flex items-center justify-center text-text/80 font-normal"
      >
        {faNum(total)} {itemLabel}
      </span>
    </div>
  );
}
