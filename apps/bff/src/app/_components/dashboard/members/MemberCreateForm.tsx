'use client';

import { useQuery } from '@tanstack/react-query';
import { useSelector } from '@tanstack/react-form';
import { AddMemberDto, type MemberResponseDto } from '@zaminnegar/api-client';
import { useEffect } from 'react';
import type { z } from 'zod';
import { api } from '@/app/_lib/api.client';
import { useAppForm } from '../../form/hooks/form';
import { DialogFooter, useDialogFormId } from '@/app/_components/Dialog';

interface MemberCreateFormProps {
  projectId: string;
  members: MemberResponseDto[];
  isOpen: boolean;
  isSubmitting: boolean;
  onCreate: (value: z.output<typeof AddMemberDto>) => void | Promise<void>;
}

async function fetchProjectInviteCandidates(projectId: string) {
  return api.client.get('/project/members/available', {
    query: { projectId },
  });
}

export default function MemberCreateForm({
  projectId,
  members,
  isOpen,
  isSubmitting,
  onCreate,
}: MemberCreateFormProps) {
  const formId = useDialogFormId();
  const usersQuery = useQuery({
    queryKey: ['project-member-invite-candidates', projectId],
    queryFn: () => fetchProjectInviteCandidates(projectId),
    enabled: isOpen,
  });
  const rolesQuery = api.get('/project/roles', {
    query: { projectId },
  }).queryOptions;
  const {
    data: roles,
    isPending: areRolesPending,
    isError: areRolesError,
  } = useQuery({ ...rolesQuery, enabled: isOpen });

  const existingUsernames = new Set(members.map((member) => member.username));
  const availableUsers = (usersQuery.data ?? []).filter(
    (user) => !existingUsernames.has(user.username),
  );
  const form = useAppForm({
    defaultValues: {
      username: '',
      roleId: '',
    },
    validators: {
      onSubmit: AddMemberDto,
    },
    onSubmit: async ({ value }) => {
      await onCreate(value);
    },
  });
  const selectedUsername = useSelector(
    form.store,
    (state) => state.values.username,
  );

  useEffect(() => {
    if (!isOpen) {
      form.reset({ username: '', roleId: '' });
    }
  }, [form, isOpen]);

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
      <form.AppField name="username">
        {(field) => (
          <field.SelectField
            label="کاربر"
            required
            placeholder={
              usersQuery.isPending ? 'در حال دریافت کاربران...' : undefined
            }
            disabled={
              usersQuery.isPending ||
              usersQuery.isError ||
              availableUsers.length === 0 ||
              isSubmitting
            }
            options={availableUsers.map((user) => ({
              label: user.username,
              value: user.username,
            }))}
          />
        )}
      </form.AppField>
      {usersQuery.isError && (
        <p className="text-sm text-action-error" role="alert">
          دریافت فهرست کاربران قابل‌افزودن ناموفق بود. دسترسی افزودن عضو به
          این پروژه را بررسی کنید.
        </p>
      )}
      {!usersQuery.isPending &&
        !usersQuery.isError &&
        availableUsers.length === 0 && (
          <p className="text-sm text-text">
            کاربر واجد شرایطی برای افزودن به این پروژه وجود ندارد.
          </p>
        )}

      <form.AppField name="roleId">
        {(field) => (
          <field.SelectField
            label="نقش کاربر"
            required
            placeholder={
              areRolesPending
                ? 'در حال دریافت نقش‌ها...'
                : selectedUsername
                  ? undefined
                  : 'ابتدا کاربر را انتخاب کنید'
            }
            disabled={
              !selectedUsername ||
              areRolesPending ||
              areRolesError ||
              !roles?.length ||
              isSubmitting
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
      {!areRolesPending && !areRolesError && roles?.length === 0 && (
        <p className="text-sm text-text" role="status">
          نقشی که اجازه واگذاری آن را داشته باشید برای این پروژه وجود ندارد.
        </p>
      )}

      <DialogFooter>
        <form.AppForm>
          <form.SubmitButton
            label="افزودن عضو"
            isLoading={isSubmitting}
            disabled={
              usersQuery.isPending ||
              usersQuery.isError ||
              areRolesPending ||
              areRolesError ||
              availableUsers.length === 0 ||
              !roles?.length
            }
          />
        </form.AppForm>
      </DialogFooter>
    </form>
  );
}
