'use client';

import DialogPopup from '@/app/_components/DeletePopup';
import { Trash2 } from 'lucide-react';

interface DeleteFeatureBoxProps {
  id: string;
  title: string;
  name: string;
  description: string;
  confirmText: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  handleDelete: () => void | Promise<void>;
}

export default function DeleteFeatureBox({
  title,
  name,
  open,
  description,
  confirmText,
  onOpenChange,
  handleDelete,
}: DeleteFeatureBoxProps) {
  return (
    <>
      <div
        dir="rtl"
        className="bg-background p-5 rounded-xl flex justify-between items-center"
      >
        <div className="flex flex-col h-full justify-between gap-4 text-md font-normal">
          <h3>{title}</h3>
          <p>{description}</p>
        </div>

        <button
          type="button"
          onClick={() => onOpenChange(true)}
          className="rounded-xl p-4 px-5 text-action-error bg-action-error/10 dark:bg-action-error/70 dark:text-current dark:hover:bg-action-error-hover hover:bg-action-error/20 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer"
        >
          <Trash2 size={18} />
          <span>{confirmText}</span>
        </button>
      </div>

      <DialogPopup
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        description={`آیا از حذف «${name}» اطمینان دارید؟`}
        confirmText={confirmText}
        onConfirm={handleDelete}
      />
    </>
  );
}
