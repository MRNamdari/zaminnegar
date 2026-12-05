'use client';

import type {
  RegisterUserDto,
  VerifyRegistrationDto,
} from '@zaminnegar/api-client';
import { Dialog } from '../../Dialog';
import MemberRegisterForm from './MemberRegisterForm';

type ActionResult = { success: true } | { success: false; message: string };

interface MemberRegisterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isRegistering: boolean;
  isVerifying: boolean;
  onRegister: (value: RegisterUserDto) => Promise<ActionResult>;
  onVerify: (value: VerifyRegistrationDto) => Promise<ActionResult>;
  onComplete: () => void;
}

export default function MemberRegisterDialog({
  open,
  onOpenChange,
  isRegistering,
  isVerifying,
  onRegister,
  onVerify,
  onComplete,
}: MemberRegisterDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="ثبت‌نام عضو"
      description="اطلاعات عضو جدید را وارد کنید و سپس شماره تلفن او را تأیید کنید."
    >
      <MemberRegisterForm
        isOpen={open}
        isRegistering={isRegistering}
        isVerifying={isVerifying}
        onRegister={onRegister}
        onVerify={onVerify}
        onComplete={onComplete}
      />
    </Dialog>
  );
}
