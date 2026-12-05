'use client';

import type { AddMemberDto, MemberResponseDto } from '@zaminnegar/api-client';
import { Dialog } from '../../Dialog';
import MemberCreateForm from './MemberCreateForm';

interface MemberCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  members: MemberResponseDto[];
  isSubmitting: boolean;
  onCreate: (value: AddMemberDto) => void | Promise<void>;
}

export default function MemberCreateDialog({
  open,
  onOpenChange,
  projectId,
  members,
  isSubmitting,
  onCreate,
}: MemberCreateDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="انتخاب عضو"
      description="یکی از کاربران ثبت‌نام‌شده را برای افزودن به این پروژه انتخاب کنید."
    >
      <MemberCreateForm
        projectId={projectId}
        members={members}
        isOpen={open}
        isSubmitting={isSubmitting}
        onCreate={onCreate}
      />
    </Dialog>
  );
}
