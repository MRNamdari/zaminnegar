'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { DialogFooter, useDialogFormId } from '../Dialog';
import { useAppForm } from '../form/hooks/form';

interface CompletingInfoDocumentsFormProps {
  file: File | null;
}

export default function CompletingInfoDocumentsForm({
  file,
}: CompletingInfoDocumentsFormProps) {
  const formId = useDialogFormId();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const form = useAppForm({
    defaultValues: {
      title: '',
      description: '',
    },
    onSubmit: () => undefined,
  });

  useEffect(() => {
    if (!file?.type.startsWith('image/')) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return (
    <form.AppForm>
      <form
        id={formId}
        dir="rtl"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
        className="space-y-5"
      >
        {file && (
          <div className="overflow-hidden rounded-xl bg-surface p-2">
            {previewUrl ? (
              <Image
                src={previewUrl}
                alt={`پیش‌نمایش ${file.name}`}
                width={1200}
                height={900}
                unoptimized
                className="max-h-64 w-full object-contain rounded-lg"
              />
            ) : (
              <p className="truncate text-sm text-text" dir="ltr">
                {file.name}
              </p>
            )}
          </div>
        )}
        <form.AppField name="title">
          {(field) => (
            <field.TextField
              label="عنوان مدرک"
              placeholder="عنوان مدرک را وارد کنید"
              maxLength={200}
              required
            />
          )}
        </form.AppField>

        <form.AppField name="description">
          {(field) => (
            <field.TextareaField
              label="توضیحات مدرک"
              placeholder="توضیحات تکمیلی مدرک را وارد کنید"
              maxLength={2000}
              rows={4}
            />
          )}
        </form.AppField>

        <DialogFooter>
          <form.SubmitButton label="ثبت اطلاعات مدرک" />
        </DialogFooter>
      </form>
    </form.AppForm>
  );
}
