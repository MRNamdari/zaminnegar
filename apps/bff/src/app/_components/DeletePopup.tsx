'use client';

import { useId, useState } from 'react';
import type { ReactNode } from 'react';

import { useAppForm } from './form/hooks/form';
import { Dialog } from './Dialog';

// ========================================
// Types
// ========================================

interface DialogPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  title?: string;
  description?: string;

  confirmText?: string;

  isLoading?: boolean;

  onConfirm: () => void | Promise<void>;
  children?: ReactNode;
}

// ========================================
// Component
// ========================================

export default function DialogPopup({
  open,
  onOpenChange,

  title = 'حذف آیتم',
  description = 'آیا از حذف این آیتم اطمینان دارید؟',

  confirmText = 'حذف',

  isLoading = false,

  onConfirm,
  children,
}: DialogPopupProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formId = useId();

  const loading = isLoading || isSubmitting;

  const form = useAppForm({
    defaultValues: {},
    onSubmit: async () => {
      if (loading) return;

      try {
        setIsSubmitting(true);

        await onConfirm();

        onOpenChange(false);
      } catch (error) {
        console.error('خطا در حذف آیتم:', error);
      } finally {
        setIsSubmitting(false);
      }
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!loading) {
          onOpenChange(value);
        }
      }}
      title={title}
      description={description}
      formId={formId}
      footer={(dialogFormId) => (
        <button
          type="submit"
          form={dialogFormId}
          disabled={loading}
          className="w-full cursor-pointer rounded-lg bg-action-error p-4 font-medium text-white hover:bg-action-error/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'در حال حذف...' : confirmText}
        </button>
      )}
    >
      <form.AppForm>
        <form
          id={formId}
          dir="rtl"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
          className="space-y-4"
        >
          {children}
        </form>
      </form.AppForm>
    </Dialog>
  );
}
