import { useQuery } from '@tanstack/react-query';
import type {
  MemberResponseDto,
  UpdateMemberDto,
} from '@zaminnegar/api-client';
import { useEffect } from 'react';
import { api } from '@/app/_lib/api.client';
import { useAppForm } from '../../form/hooks/form';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';

interface MemberUpdateFormProps {
  member?: MemberResponseDto;
  isOpen: boolean;
  isSubmitting: boolean;
  onUpdate: (value: UpdateMemberDto) => void | Promise<void>;
}

export default function MemberUpdateForm({
  member,
  isOpen,
  isSubmitting,
  onUpdate,
}: MemberUpdateFormProps) {
  const formId = useDialogFormId();
  const rolesQuery = api.get('/project/roles', {
    query: { projectId: member?.projectId },
  }).queryOptions;
  const {
    data: roles,
    isPending: areRolesPending,
    isError: areRolesError,
  } = useQuery({
    ...rolesQuery,
    enabled: isOpen && Boolean(member?.projectId),
  });

  const form = useAppForm({
    defaultValues: {
      roleId: member?.roleId ?? '',
    },
    onSubmit: async ({ value }) => {
      await onUpdate(value);
    },
  });

  useEffect(() => {
    if (!isOpen) {
      form.reset({
        roleId: '',
      });
      return;
    }

    form.reset({
      roleId: member?.roleId ?? '',
    });
  }, [form, isOpen, member]);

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
      <form.AppField name="roleId">
        {(field) => (
          <field.SelectField
            label="نقش کاربر"
            required
            placeholder={
              areRolesPending ? 'در حال دریافت نقش‌ها...' : undefined
            }
            disabled={
              areRolesPending ||
              areRolesError ||
              isSubmitting ||
              !member?.projectId
            }
            options={(roles ?? []).map((role) => ({
              label: role.displayName ?? role.name,
              value: role.id,
            }))}
          />
        )}
      </form.AppField>
      {areRolesError && (
        <p className="text-sm text-action-error" role="alert">
          دریافت فهرست نقش‌های پروژه با خطا مواجه شد.
        </p>
      )}

      <DialogFooter>
        <form.AppForm>
          <form.SubmitButton
            label="ذخیره تغییرات"
            isLoading={isSubmitting}
            disabled={areRolesPending || areRolesError || !member?.projectId}
          />
        </form.AppForm>
      </DialogFooter>
    </form>
  );
}
