'use client';

import { useState } from 'react';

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
}: DialogPopupProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    >
      <form.AppForm>
        <form
          dir="rtl"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
          className="flex items-center justify-start gap-3"
        >
          <form.SubmitButton
            label={confirmText}
            loadingText="در حال حذف..."
            isLoading={loading}
          />
        </form>
      </form.AppForm>
    </Dialog>
  );
}
