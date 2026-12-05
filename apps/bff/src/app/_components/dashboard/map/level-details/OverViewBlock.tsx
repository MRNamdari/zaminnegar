import { useQuery } from '@tanstack/react-query';
import OverViewCard from './OverViewCard';
import { api } from '@/app/_lib/api.client';
import OverViewInfo from './OverViewInfo';
import { PanelLeftClose } from 'lucide-react';
import { useWorkspaceActions } from '@/app/features/map-editor';
import { easeInOut, motion } from 'motion/react';

interface OverViewBlockProps {
  id: string;
  level: 'parcel' | 'block' | 'retion';
}

export default function OverViewBlock({ id, level }: OverViewBlockProps) {
  // get details block
  const { data, error, isLoading } = useQuery(
    api.get('/blocks/{id}/detail', { path: { id } }).queryOptions,
  );

  const { clearSelection } = useWorkspaceActions();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex w-full items-center justify-between dir">
        <div className="flex items-center gap-3">
          <button
            onClick={() => clearSelection()}
            className="w-fit cursor-pointer"
          >
            <PanelLeftClose className="text-surface-muted" />
          </button>
          <h3 className="text-xl font-semibold text-text">جزئیات قطعه</h3>
        </div>
        <p className="flex items-center gap-2 text-sm text-text">
          انتخاب شده
          <motion.span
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
            className="h-3 w-3 rounded-full bg-map-blue"
          />
        </p>
      </div>
      {isLoading ? (
        <p>درحال بارگذاری...</p>
      ) : error || !data ? (
        <p>بارگذاری با خطا مواجه شد!</p>
      ) : (
        <>
          <OverViewCard data={data} level={level} />
          <OverViewInfo data={data} level="block" />
        </>
      )}
    </div>
  );
}
