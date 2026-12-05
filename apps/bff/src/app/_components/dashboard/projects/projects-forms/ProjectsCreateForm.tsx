import { useAppForm } from '@/app/_components/form/hooks/form';
import { CreateProjectDto } from '@zaminnegar/api-client';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';

interface ProjectsCreateFormProps {
  onCreate: (value: CreateProjectDto) => void | Promise<void>;
  onCancel?: () => void;
}

export default function ProjectsCreateForm({
  onCreate,
  onCancel,
}: ProjectsCreateFormProps) {
  const formId = useDialogFormId();
  const form = useAppForm({
    defaultValues: {
      name: '',
      description: '',
    },
    onSubmit: async ({ value }) => {
      await onCreate(value);
    },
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
            label="نام پروژه"
            placeholder="نام پروژه را وارد کنید"
          />
        )}
      </form.AppField>

      <form.AppField name="description">
        {(field) => (
          <field.TextareaField
            label="توضیحات"
            placeholder="توضیحات پروژه را وارد کنید"
          />
        )}
      </form.AppField>

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <DialogFooter>
            <div className="flex gap-3">
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isSubmitting}
                  className="w-full cursor-pointer rounded-lg bg-surface p-4 font-medium text-text hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  بازگشت
                </button>
              )}
              <form.AppForm>
                <form.SubmitButton label="ایجاد پروژه" />
              </form.AppForm>
            </div>
          </DialogFooter>
        )}
      </form.Subscribe>
    </form>
  );
}
