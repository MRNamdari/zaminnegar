'use client';

import { useMemo, useState } from 'react';
import { useTable, type ColumnDef } from '@tanstack/react-table';
import type {
  AddMemberDto,
  MemberResponseDto as Member,
  UpdateMemberDto,
} from '@zaminnegar/api-client';
import { Pencil, Plus, Trash2, UserShield } from 'lucide-react';
import { faNum } from '@/app/util';
import Search from '@/app/_components/dashboard/Search';
import {
  BASIC_TABLE_FEATURES,
  Table,
  type BasicTableFeatures,
} from '@/app/_components/dashboard/table/Table';
import { useRouter } from 'next/navigation';
import DialogPopup from '../../DeletePopup';
import { Dialog } from '../../Dialog';
import {
  useAddProjectMemberMutation,
  useDeleteProjectMemberMutation,
  useUpdateProjectMemberMutation,
} from '@/app/features/members/mutation';
import { toast } from 'react-toastify';
import MemberUpdateForm from './MemberUpdateForm';
import MemberCreateForm from './MemberCreateForm';

interface MembersTableProps {
  data: Member[];
  projectId: string;
  onEditMember?: (member: Member) => void;
  onDeleteMember?: (member: Member) => void;
}

const joinedAtFormatter = new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'medium',
});

export default function MembersTable({
  data,
  projectId,
  onEditMember,
  onDeleteMember,
}: MembersTableProps) {
  const [search, setSearch] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const query = search.trim().toLocaleLowerCase();
  const router = useRouter();
  const addMemberMutation = useAddProjectMemberMutation();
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
    const result = await addMemberMutation.mutateAsync({ projectId, value });
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setIsAddDialogOpen(false);
    toast.success('عضو با موفقیت به پروژه اضافه شد');
    router.refresh();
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
        return (
          <span>
            {joinedAtFormatter.format(new Date(createdAt))}
          </span>
        );
      },
    },
    {
      id: 'actions',
      header: 'عملیات',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-start gap-2.5">
          <button
            type="button"
            title="مدیریت نقش ها"
            onClick={() => router.push('/access-management')}
            className="rounded-xl p-3 transition duration-300 flex items-center gap-3 font-normal text-sm cursor-pointer bg-surface-muted/60 hover:bg-surface-muted-hover/70"
            >
            <UserShield size={17} />
            <span>مدیریت نقش ها</span>
          </button>
          <button
            type="button"
            title="ویرایش عضو"
            onClick={() => handleEditMember(row.original)}
            className="flex cursor-pointer items-center gap-3 rounded-xl bg-surface-muted/60 p-3 text-sm font-normal transition duration-300 hover:bg-surface-muted-hover/70"
          >
            <Pencil size={17} />
            <span>ویرایش</span>
          </button>
          <button
            type="button"
            title="حذف عضو"
            onClick={() => handleDeleteMember(row.original)}
            className="flex cursor-pointer items-center gap-3 rounded-xl bg-action-error/10 p-3 text-sm font-normal text-action-error transition duration-300 hover:bg-action-error/20 dark:bg-action-error/70 dark:text-current dark:hover:bg-action-error-hover"
          >
            <Trash2 size={17} />
            <span>حذف</span>
          </button>
        </div>
      ),
    },
  ];

  const table = useTable({
    features: BASIC_TABLE_FEATURES,
    columns,
    data: filteredMembers,
  });

  return (
    <div className="space-y-4">
      <Search onSearch={setSearch} />
      <Table table={table} />

      <button
        type="button"
        title="افزودن عضو"
        onClick={() => setIsAddDialogOpen(true)}
        className="fixed bottom-15 left-4 cursor-pointer rounded-full bg-action-primary p-4 shadow-lg shadow-action-primary-hover/20"
      >
        <Plus className="text-black-fixed" />
      </button>

      <Dialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        title="افزودن عضو"
        description="کاربر و نقش موردنظر را برای افزودن به این پروژه انتخاب کنید."
      >
        <MemberCreateForm
          projectId={projectId}
          members={data}
          isOpen={isAddDialogOpen}
          isSubmitting={addMemberMutation.isPending}
          onCreate={handleCreateMember}
        />
      </Dialog>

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

      <DialogPopup
        open={isDeleteDialogOpen}
        onOpenChange={handleCloseDeleteDialog}
        title="حذف عضو"
        description={`آیا از حذف «${selectedMember?.username ?? ''}» از این پروژه اطمینان دارید؟`}
        confirmText="حذف عضو"
        isLoading={deleteMemberMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
