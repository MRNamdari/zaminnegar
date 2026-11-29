import { useAppForm } from '@/app/_components/form/hooks/form';
import { useEffect } from 'react';
import { OwnerResponseDto, UpdateOwnerDto as UpdateOwnerValues } from '@zaminnegar/api-client';

interface OwnersUpdateFormProps {
  owner: OwnerResponseDto;
  onUpdate: (value: UpdateOwnerValues) => void | Promise<void>;
}

export default function OwnersUpdateForm({
  owner,
  onUpdate,
}: OwnersUpdateFormProps) {
  let defaultValues: UpdateOwnerValues = {
    name: owner?.name ?? '',
    phone: owner?.phone ?? '',
  };

  const form = useAppForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      await onUpdate(value);
    },
  });
  useEffect(() => {
    form.reset({
      name: owner?.name ?? '',
      phone: owner?.phone ?? '',
    });
  }, [owner]);
  return (
    <form
      dir="rtl"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      className="space-y-5"
    >
      <div className="flex items-center gap-2">
        <form.AppField name="name">
          {(field) => (
            <field.TextField
              label="نام مالک"
              placeholder="نام مالک را وارد کنید"
            />
          )}
        </form.AppField>

        <form.AppField name="phone">
          {(field) => (
            <field.TextField
              label="شماره تلفن مالک"
              placeholder="شماره تلفن مالک را وارد کنید"
            />
          )}
        </form.AppField>
      </div>

      <form.AppForm>
        <form.SubmitButton label="ذخیره تغییرات" />
      </form.AppForm>
    </form>
  );
}
