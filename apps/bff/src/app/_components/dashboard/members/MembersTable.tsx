'use client';

import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTable, type ColumnDef } from '@tanstack/react-table';
import type {
  AddMemberDto,
  MemberResponseDto as Member,
  RegisterUserDto,
  UpdateMemberDto,
  VerifyRegistrationDto,
} from '@zaminnegar/api-client';
import { Pencil, Plus, Trash2, UserShield } from 'lucide-react';
import { faNum } from '@/app/util';
import Search from '@/app/_components/dashboard/Search';
import {
  BASIC_TABLE_FEATURES,
  Table,
  type BasicTableFeatures,
} from '@/app/_components/dashboard/table/Table';
import type { DashboardTableProps } from '@/app/_components/dashboard/table/dashboard-table-props';
import { useDashboardTableQueryState } from '@/app/_components/dashboard/table/use-dashboard-table-query-state';
import { useRouter } from 'next/navigation';
import DialogPopup from '../../DeletePopup';
import { Dialog } from '../../Dialog';
import {
  useAddProjectMemberMutation,
  useDeleteProjectMemberMutation,
  useUpdateProjectMemberMutation,
} from '@/app/features/members/mutation';
import {
  useRegisterMemberMutation,
  useVerifyMemberRegistrationMutation,
} from '@/app/features/auth/mutation';
import { toast } from 'react-toastify';
import MemberUpdateForm from './MemberUpdateForm';
import MemberCreateDialog from './MemberCreateDialog';
import MemberRegisterDialog from './MemberRegisterDialog';

interface MembersTableProps
  extends DashboardTableProps<{
    create: boolean;
    update: boolean;
    delete: boolean;
    roleRead: boolean;
  }> {
  data: Member[];
  projectId: string;
  currentUserId: string;
  onEditMember?: (member: Member) => void;
  onDeleteMember?: (member: Member) => void;
}

const joinedAtFormatter = new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'medium',
});

export default function MembersTable({
  data,
  permission,
  projectId,
  currentUserId,
  page: initialPage,
  limit: initialLimit,
  search: initialSearch,
  onEditMember,
  onDeleteMember,
}: MembersTableProps) {
  const [{ page, limit, search }, setQueryParams] =
    useDashboardTableQueryState({
      page: initialPage,
      limit: initialLimit,
      search: initialSearch,
    });
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [isSelectDialogOpen, setIsSelectDialogOpen] = useState(false);
  const [isRegisterDialogOpen, setIsRegisterDialogOpen] = useState(false);
  const query = search.trim().toLocaleLowerCase();
  const router = useRouter();
  const queryClient = useQueryClient();
  const addMemberMutation = useAddProjectMemberMutation();
  const registerMemberMutation = useRegisterMemberMutation();
  const verifyMemberRegistrationMutation =
    useVerifyMemberRegistrationMutation();
  const deleteMemberMutation = useDeleteProjectMemberMutation();
  const updateMemberMutation = useUpdateProjectMemberMutation();

  const filteredMembers = useMemo(
    () =>
      data.filter((member) =>
        [member.username, member.email, member.phone, member.roleName]
          .filter((value): value is string => Boolean(value))
          .some((value) => value.toLocaleLowerCase().includes(query)),
      ),
    [data, query],
  );
  const pagedMembers = useMemo(
    () => filteredMembers.slice((page - 1) * limit, page * limit),
    [filteredMembers, limit, page],
  );

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member>();

  const handleDeleteMember = (member: Member) => {
    if (onDeleteMember) {
      onDeleteMember(member);
      return;
    }

    setSelectedMember(member);
    setIsDeleteDialogOpen(true);
  };

  const handleCloseDeleteDialog = (open: boolean) => {
    setIsDeleteDialogOpen(open);
    if (!open) {
      setSelectedMember(undefined);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedMember) return;

    const result = await deleteMemberMutation.mutateAsync({
      projectId: selectedMember.projectId,
      userId: selectedMember.userId,
    });
    if (!result.success) {
      toast.error(result.message);
      throw new Error(result.message);
    }

    toast.success('عضو با موفقیت از پروژه حذف شد');
    router.refresh();
  };

  const handleCreateMember = async (value: AddMemberDto) => {
    try {
      const result = await addMemberMutation.mutateAsync({ projectId, value });
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      setIsSelectDialogOpen(false);
      toast.success('عضو با موفقیت به پروژه اضافه شد');
      router.refresh();
    } catch (error) {
      console.error('Add project member failed:', error);
      toast.error(
        error instanceof Error ? error.message : 'خطا در افزودن عضو به پروژه.',
      );
    }
  };

  const handleRegisterMember = async (value: RegisterUserDto) => {
    try {
      return await registerMemberMutation.mutateAsync(value);
    } catch (error) {
      console.error('Register member failed:', error);
      return {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : 'خطا در ثبت‌نام عضو. دوباره تلاش کنید.',
      } as const;
    }
  };

  const handleVerifyMemberRegistration = async (
    value: VerifyRegistrationDto,
  ) => {
    try {
      return await verifyMemberRegistrationMutation.mutateAsync(value);
    } catch (error) {
      console.error('Verify member registration failed:', error);
      return {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : 'خطا در تأیید شماره تلفن. دوباره تلاش کنید.',
      } as const;
    }
  };

  const handleMemberRegistrationComplete = () => {
    void queryClient.invalidateQueries({
      queryKey: ['project-member-invite-candidates', projectId],
    });
    setIsRegisterDialogOpen(false);
  };

  const handleEditMember = (member: Member) => {
    if (onEditMember) {
      onEditMember(member);
      return;
    }

    setSelectedMember(member);
    setIsEditDialogOpen(true);
  };

  const handleCloseEditDialog = (open: boolean) => {
    setIsEditDialogOpen(open);
    if (!open) {
      setSelectedMember(undefined);
    }
  };

  const handleUpdateMember = async (value: UpdateMemberDto) => {
    if (!selectedMember) return;

    const result = await updateMemberMutation.mutateAsync({
      projectId: selectedMember.projectId,
      userId: selectedMember.userId,
      value,
    });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setIsEditDialogOpen(false);
    setSelectedMember(undefined);
    toast.success('نقش عضو با موفقیت تغییر کرد');
    router.refresh();
  };

  const columns: ColumnDef<BasicTableFeatures, Member>[] = [
    {
      accessorKey: 'username',
      header: 'نام کاربری',
      cell: ({ getValue }) => (
        <span className="font-medium text-primary">{getValue<string>()}</span>
      ),
    },
    {
      accessorKey: 'phone',
      header: 'شماره تماس',
      cell: ({ getValue }) => {
        const phone = getValue<string | undefined>();
        return <span dir="ltr">{phone ? faNum(phone) : '—'}</span>;
      },
    },
    {
      accessorKey: 'email',
      header: 'ایمیل',
      cell: ({ getValue }) => (
        <span dir="ltr">{getValue<string | null | undefined>() || '—'}</span>
      ),
    },
    {
      accessorKey: 'roleDisplayName',
      header: 'نقش',
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-2">
          {row.original.roleDisplayName ?? row.original.roleName}
        </span>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: 'تاریخ عضویت',
      cell: ({ getValue }) => {
        const createdAt = getValue<Date>();
        return <span>{joinedAtFormatter.format(new Date(createdAt))}</span>;
      },
    },
  ];

  (permission.update || permission.delete || permission.roleRead) &&
    columns.push({
      id: 'actions',
      header: 'عملیات',
      enableSorting: false,
      cell: ({ row }) => {
        const isCurrentUser = row.original.userId === currentUserId;

        return (
          <div className="flex items-center justify-start gap-2.5">
            {permission.roleRead && (
              <button
                type="button"
                title="مدیریت نقش ها"
                onClick={() => router.push('/dashboard/access-management')}
                className="rounded-xl p-3 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer bg-surface-muted/60 hover:bg-surface-muted-hover/70"
              >
                <UserShield size={17} />
                <span>مدیریت نقش ها</span>
              </button>
            )}
            {permission.update && (
              <button
                type="button"
                title="ویرایش عضو"
                disabled={isCurrentUser}
                onClick={() => handleEditMember(row.original)}
                className={`${isCurrentUser ? 'cursor-pointer disabled:cursor-not-allowed opacity-60' : ""} flex cursor-pointer items-center gap-3 rounded-xl bg-surface-muted/60 p-3 text-sm font-normal transition duration-300 hover:bg-surface-muted-hover/70`}
              >
                <Pencil size={17} />
                <span>ویرایش</span>
              </button>
            )}
            {permission.delete && (
              <button
                type="button"
                title="حذف عضو"
                disabled={isCurrentUser}
                onClick={() => handleDeleteMember(row.original)}
                className={`${isCurrentUser ? 'cursor-pointer disabled:cursor-not-allowed opacity-60' : ""} flex cursor-pointer items-center gap-3 rounded-xl bg-action-error/10 p-3 text-sm font-normal text-action-error transition duration-300 hover:bg-action-error/20 dark:bg-action-error/70 dark:text-current dark:hover:bg-action-error-hover`}
              >
                <Trash2 size={17} />
                <span>حذف</span>
              </button>
            )}
          </div>
        );
      },
    });

  const table = useTable({
    features: BASIC_TABLE_FEATURES,
    columns,
    data: pagedMembers,
  });

  return (
    <div className="space-y-4">
      <Search
        key={search}
        initialValue={search}
        onSearch={(value) => void setQueryParams({ search: value, page: 1 })}
      />
      <Table
        table={table}
        onPageChange={(nextPage) =>
          void setQueryParams({ page: nextPage })
        }
        pagination={{
          page,
          limit,
          total: filteredMembers.length,
          itemLabel: 'عضو',
        }}
      />

      <div className="fixed bottom-15 left-4 z-40">
        {isAddMenuOpen && (
          <div
            role="menu"
            aria-label="گزینه‌های افزودن عضو"
            className="absolute bottom-0 left-full ml-3 flex min-w-44 flex-col gap-1 rounded-xl border border-border bg-background p-2 shadow-xl"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsAddMenuOpen(false);
                setIsSelectDialogOpen(true);
              }}
              className="cursor-pointer rounded-lg px-4 py-3 text-right text-sm hover:bg-surface-muted"
            >
              انتخاب عضو
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsAddMenuOpen(false);
                setIsRegisterDialogOpen(true);
              }}
              className="cursor-pointer rounded-lg px-4 py-3 text-right text-sm hover:bg-surface-muted"
            >
              ثبت‌نام عضو
            </button>
          </div>
        )}
        {permission.create && (
          <button
            type="button"
            title="افزودن عضو"
            aria-label="افزودن عضو"
            aria-haspopup="menu"
            aria-expanded={isAddMenuOpen}
            onClick={() => setIsAddMenuOpen((isOpen) => !isOpen)}
            className="cursor-pointer rounded-full bg-action-primary p-4 shadow-lg shadow-action-primary-hover/20"
          >
            <Plus className="text-black-fixed" />
          </button>
        )}
      </div>

      {permission.create && (
        <>
          <MemberCreateDialog
            open={isSelectDialogOpen}
            onOpenChange={setIsSelectDialogOpen}
            projectId={projectId}
            members={data}
            isSubmitting={addMemberMutation.isPending}
            onCreate={handleCreateMember}
          />

          <MemberRegisterDialog
            open={isRegisterDialogOpen}
            onOpenChange={setIsRegisterDialogOpen}
            isRegistering={registerMemberMutation.isPending}
            isVerifying={verifyMemberRegistrationMutation.isPending}
            onRegister={handleRegisterMember}
            onVerify={handleVerifyMemberRegistration}
            onComplete={handleMemberRegistrationComplete}
          />
        </>
      )}
      {permission.update && (
        <Dialog
          open={isEditDialogOpen}
          onOpenChange={handleCloseEditDialog}
          title="ویرایش نقش عضو"
          description={`نقش «${selectedMember?.username ?? ''}» را تغییر دهید.`}
        >
          <MemberUpdateForm
            member={selectedMember}
            isOpen={isEditDialogOpen}
            isSubmitting={updateMemberMutation.isPending}
            onUpdate={handleUpdateMember}
          />
        </Dialog>
      )}
      {permission.delete && (
        <DialogPopup
          open={isDeleteDialogOpen}
          onOpenChange={handleCloseDeleteDialog}
          title="حذف عضو"
          description={`آیا از حذف «${selectedMember?.username ?? ''}» از این پروژه اطمینان دارید؟`}
          confirmText="حذف عضو"
          isLoading={deleteMemberMutation.isPending}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
