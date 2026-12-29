'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { CreateTicketDto } from '@zaminnegar/api-client';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';
import { useAppForm } from '@/app/_components/form/hooks/form';
import { api } from '@/app/_lib/api.client';

interface ComplaintsCreateFormProps {
  onCreated: () => void;
}

export default function ComplaintsCreateForm({
  onCreated,
}: ComplaintsCreateFormProps) {
  const formId = useDialogFormId();
  const queryClient = useQueryClient();
  const currentUserQuery = api.get('/auth/me').queryOptions;
  const {
    data: currentUser,
    isPending: isCurrentUserPending,
    isError: isCurrentUserError,
  } = useQuery(currentUserQuery);
  const ownerId = currentUser?.ownerId;
  const parcelsQuery = api.get('/owners/{id}/parcels', {
    path: { id: ownerId ?? '' },
  }).queryOptions;
  const {
    data: ownerships,
    isPending: areParcelsPending,
    isError: areParcelsError,
  } = useQuery({ ...parcelsQuery, enabled: Boolean(ownerId) });
  const {
    data: complaintSubjects,
    isPending: areSubjectsPending,
    isError: areSubjectsError,
  } = useQuery(api.get('/tickets/subjects').queryOptions);
  const createTicket = useMutation(
    api.mutation('post', '/tickets').mutationOptions,
  );
  const form = useAppForm({
    defaultValues: {
      title: '',
      subject: '',
      parcelId: '',
      description: '',
    },
    onSubmit: async ({ value }) => {
      const selectedOwnership = ownerships?.find(
        ({ parcel }) => parcel.id === value.parcelId,
      );
      if (!selectedOwnership) {
        toast.error('لطفاً یکی از قطعه‌های خود را انتخاب کنید.');
        return;
      }

      try {
        const body = CreateTicketDto.parse({
          projectId: selectedOwnership.parcel.projectId,
          parcelId: selectedOwnership.parcel.id,
          subject: value.subject,
          title: value.title.trim(),
          content: value.description.trim(),
        });
        await createTicket.mutateAsync({ body });
        await queryClient.invalidateQueries({
          queryKey: api.get('/tickets').queryOptions.queryKey,
        });
        toast.success('شکایت با موفقیت ثبت شد.');
        onCreated();
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : 'ثبت شکایت انجام نشد.',
        );
      }
    },
  });

  const isLoading =
    isCurrentUserPending ||
    areSubjectsPending ||
    Boolean(ownerId && areParcelsPending);
  const isReady =
    Boolean(ownerId) &&
    Boolean(currentUser?.activeProjectId) &&
    Boolean(ownerships?.length) &&
    Boolean(complaintSubjects?.length) &&
    !isLoading &&
    !areParcelsError &&
    !areSubjectsError;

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
      {isLoading && (
        <p role="status" className="text-sm text-text/70">
          در حال دریافت قطعه‌ها و موضوع‌های شکایت...
        </p>
      )}
      {!isCurrentUserPending && !ownerId && (
        <p role="alert" className="text-sm text-action-error">
          {isCurrentUserError
            ? 'دریافت اطلاعات حساب ناموفق بود.'
            : 'اطلاعات مالک برای حساب شما در دسترس نیست.'}
        </p>
      )}
      {!isCurrentUserPending && ownerId && !currentUser?.activeProjectId && (
        <p role="alert" className="text-sm text-action-error">
          برای ثبت شکایت، ابتدا یک پروژه انتخاب کنید.
        </p>
      )}
      {(areParcelsError || areSubjectsError) && (
        <p role="alert" className="text-sm text-action-error">
          دریافت اطلاعات فرم ناموفق بود. لطفاً فرم را دوباره باز کنید.
        </p>
      )}
      {!isLoading && !areParcelsError && ownerships?.length === 0 && (
        <p role="alert" className="text-sm text-action-error">
          برای ثبت شکایت، ابتدا باید قطعه‌ای به مالکیت شما ثبت شده باشد.
        </p>
      )}

      <form.AppField
        name="title"
        validators={{
          onSubmit: ({ value }) =>
            value.trim().length >= 3 && value.trim().length <= 100
              ? undefined
              : 'عنوان شکایت باید بین ۳ تا ۱۰۰ نویسه باشد.',
        }}
      >
        {(field) => (
          <field.TextField
            label="عنوان شکایت"
            placeholder="عنوان شکایت را وارد کنید"
            required
            maxLength={100}
            disabled={!isReady}
          />
        )}
      </form.AppField>

      <form.AppField
        name="parcelId"
        validators={{
          onSubmit: ({ value }) => (value ? undefined : 'یک قطعه انتخاب کنید.'),
        }}
      >
        {(field) => (
          <field.SelectField
            label="قطعه"
            placeholder="قطعه موردنظر را انتخاب کنید"
            options={(ownerships ?? []).map(({ parcel }) => ({
              label: parcel.name,
              value: parcel.id,
            }))}
            required
            disabled={!isReady}
          />
        )}
      </form.AppField>

      <form.AppField
        name="subject"
        validators={{
          onSubmit: ({ value }) =>
            value ? undefined : 'موضوع شکایت را انتخاب کنید.',
        }}
      >
        {(field) => (
          <field.SelectField
            label="موضوع شکایت"
            placeholder="موضوع شکایت را انتخاب کنید"
            options={(complaintSubjects ?? []).map(({ label, value }) => ({
              label,
              value,
            }))}
            required
            disabled={!isReady}
          />
        )}
      </form.AppField>

      <form.AppField
        name="description"
        validators={{
          onSubmit: ({ value }) =>
            value.trim() ? undefined : 'توضیحات شکایت را وارد کنید.',
        }}
      >
        {(field) => (
          <field.TextareaField
            label="توضیحات"
            placeholder="توضیحات شکایت را وارد کنید"
            rows={5}
            required
            disabled={!isReady}
          />
        )}
      </form.AppField>

      <DialogFooter>
        <form.AppForm>
          <form.SubmitButton
            label="ثبت شکایت"
            isLoading={createTicket.isPending}
            disabled={!isReady}
          />
        </form.AppForm>
      </DialogFooter>
    </form>
  );
}
