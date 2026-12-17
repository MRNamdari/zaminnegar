'use client';

import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';
import { useAppForm } from '@/app/_components/form/hooks/form';

const complaintSubjects = [
  { label: 'مشکلات مربوط به قطعه', value: 'parcel' },
  { label: 'اطلاعات مالکیت', value: 'ownership' },
  { label: 'پیگیری درخواست', value: 'request' },
  { label: 'مشکلات سامانه', value: 'system' },
  { label: 'سایر موارد', value: 'other' },
];

export default function ComplaintsCreateForm() {
  const formId = useDialogFormId();
  const form = useAppForm({
    defaultValues: {
      name: '',
      subject: '',
      description: '',
    },
    onSubmit: () => undefined,
  });

  return (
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
      <form.AppField name="name">
        {(field) => (
          <field.TextField
            label="نام شکایت"
            placeholder="نام شکایت را وارد کنید"
            required
          />
        )}
      </form.AppField>

      <form.AppField name="subject">
        {(field) => (
          <field.SelectField
            label="موضوع شکایت"
            placeholder="موضوع شکایت را انتخاب کنید"
            options={complaintSubjects}
            required
          />
        )}
      </form.AppField>

      <form.AppField name="description">
        {(field) => (
          <field.TextareaField
            label="توضیحات"
            placeholder="توضیحات شکایت را وارد کنید"
            rows={5}
            required
          />
        )}
      </form.AppField>

      <DialogFooter>
        <form.AppForm>
          <form.SubmitButton label="ثبت شکایت" />
        </form.AppForm>
      </DialogFooter>
    </form>
  );
}
