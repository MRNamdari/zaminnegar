'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { z } from 'zod';
import { fromSafePromise } from 'neverthrow';

import {
  Dialog,
  DialogContentTransition,
  useDialogFormId,
} from '@/app/_components/Dialog';
import { useAppForm } from '@/app/_components/form/hooks/form';
import { api } from '@/app/_lib/api.client';

interface ForgotPassProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const requestCodeSchema = z.object({
  username: z.string().min(1, 'نام کاربری را وارد کنید'),
});

const resetPasswordSchema = z
  .object({
    verifyCode: z.string().min(1, 'کد تایید را وارد کنید'),
    newPassword: z
      .string()
      .min(10, 'گذرواژه باید حداقل ۱۰ نویسه باشد')
      .max(128, 'گذرواژه نمی‌تواند بیشتر از ۱۲۸ نویسه باشد'),
    confirmNewPassword: z
      .string()
      .min(1, 'تکرار گذرواژه را وارد کنید'),
  })
  .refine((value) => value.newPassword === value.confirmNewPassword, {
    message: 'گذرواژه و تکرار آن یکسان نیستند',
    path: ['confirmNewPassword'],
  });

export default function ForgotPass({
  open,
  onOpenChange,
}: ForgotPassProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="فراموشی گذرواژه"
      description="برای تغییر گذرواژه، اطلاعات زیر را وارد کنید."
    >
      <ForgotPassForm open={open} onOpenChange={onOpenChange} />
    </Dialog>
  );
}

function getErrorCode(body: unknown): string | undefined {
  return typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    typeof body.code === 'string'
    ? body.code
    : undefined;
}

function getRequestCodeErrorMessage(status: number, code?: string) {
  if (code === 'OTP_COOLDOWN') {
    return 'کد به‌تازگی ارسال شده است؛ کمی بعد دوباره تلاش کنید.';
  }
  if (code === 'OTP_RATE_LIMITED' || status === 429) {
    return 'تعداد درخواست‌ها بیش از حد مجاز است. بعداً دوباره تلاش کنید.';
  }
  if (status === 400) return 'نام کاربری واردشده معتبر نیست.';
  return 'ارسال کد با خطا مواجه شد. دوباره تلاش کنید.';
}

function getResetPasswordErrorMessage(status: number, code?: string) {
  if (code === 'INVALID_OTP') {
    return 'کد تأیید نادرست، منقضی یا قبلاً استفاده شده است.';
  }
  if (code === 'OTP_ATTEMPTS_EXCEEDED') {
    return 'تعداد تلاش‌های واردکردن کد به پایان رسیده است.';
  }
  if (status === 429) {
    return 'تعداد درخواست‌ها بیش از حد مجاز است. بعداً دوباره تلاش کنید.';
  }
  if (status === 400) return 'اطلاعات واردشده معتبر نیست.';
  return 'تغییر گذرواژه با خطا مواجه شد. دوباره تلاش کنید.';
}

function ForgotPassForm({
  open,
  onOpenChange,
}: ForgotPassProps) {
  const formId = useDialogFormId();
  const [step, setStep] = useState<'request-code' | 'reset-password'>(
    'request-code',
  );
  const [identifier, setIdentifier] = useState('');

  const requestCodeForm = useAppForm({
    defaultValues: {
      username: '',
    },
    validators: {
      onSubmit: requestCodeSchema,
    },
    onSubmit: async ({ value }) => {
      const result = await fromSafePromise(
        Promise.resolve().then(() =>
          api.client.post('/auth/password/forgot', {
            body: { identifier: value.username },
            withResponse: true,
          }),
        ),
      );

      if (result.isErr()) {
        console.error('Request password reset code error:', result.error);
        toast.error('ارتباط با سرور برقرار نشد.');
        return;
      }

      const response = result.value;
      if (!response.ok) {
        toast.error(
          getRequestCodeErrorMessage(
            response.status,
            getErrorCode(response.data),
          ),
        );
        return;
      }

      setIdentifier(value.username);
      setStep('reset-password');
      toast.info('اگر این نام کاربری معتبر باشد، کد تأیید ارسال می‌شود.');
    },
  });

  const resetPasswordForm = useAppForm({
    defaultValues: {
      verifyCode: '',
      newPassword: '',
      confirmNewPassword: '',
    },
    validators: {
      onSubmit: resetPasswordSchema,
    },
    onSubmit: async ({ value }) => {
      const result = await fromSafePromise(
        Promise.resolve().then(() =>
          api.client.post('/auth/password/reset', {
            body: {
              identifier,
              code: value.verifyCode,
              newPassword: value.newPassword,
            },
            withResponse: true,
          }),
        ),
      );

      if (result.isErr()) {
        console.error('Reset password error:', result.error);
        toast.error('ارتباط با سرور برقرار نشد.');
        return;
      }

      const response = result.value;
      if (!response.ok) {
        toast.error(
          getResetPasswordErrorMessage(
            response.status,
            getErrorCode(response.data),
          ),
        );
        return;
      }

      toast.success('گذرواژه با موفقیت تغییر کرد. لطفاً وارد شوید.');
      onOpenChange(false);
    },
  });

  useEffect(() => {
    if (open) return;

    setStep('request-code');
    setIdentifier('');
    requestCodeForm.reset();
    resetPasswordForm.reset();
  }, [open, requestCodeForm, resetPasswordForm]);

  return (
    <DialogContentTransition transitionKey={step}>
      <form
        id={formId}
        dir="rtl"
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (step === 'request-code') {
            void requestCodeForm.handleSubmit();
          } else {
            void resetPasswordForm.handleSubmit();
          }
        }}
      >
        {step === 'request-code' ? (
          <requestCodeForm.AppForm>
            <requestCodeForm.AppField name="username">
              {(field) => (
                <field.TextField
                  label="نام کاربری"
                  placeholder="نام کاربری خود را وارد کنید"
                  required
                />
              )}
            </requestCodeForm.AppField>

            <requestCodeForm.SubmitButton
              label="ارسال کد تأیید"
              loadingText="در حال ارسال..."
            />
          </requestCodeForm.AppForm>
        ) : (
          <resetPasswordForm.AppForm>
            <resetPasswordForm.AppField name="verifyCode">
              {(field) => (
                <field.TextField
                  label="کد تأیید"
                  placeholder="کد ارسال‌شده را وارد کنید"
                  required
                />
              )}
            </resetPasswordForm.AppField>

            <resetPasswordForm.AppField name="newPassword">
              {(field) => (
                <field.TextField
                  label="گذرواژه جدید"
                  placeholder="گذرواژه جدید را وارد کنید"
                  type="password"
                  required
                />
              )}
            </resetPasswordForm.AppField>

            <resetPasswordForm.AppField name="confirmNewPassword">
              {(field) => (
                <field.TextField
                  label="تکرار گذرواژه جدید"
                  placeholder="گذرواژه جدید را دوباره وارد کنید"
                  type="password"
                  required
                />
              )}
            </resetPasswordForm.AppField>

            <resetPasswordForm.SubmitButton
              label="تغییر گذرواژه"
              loadingText="در حال تغییر..."
            />
          </resetPasswordForm.AppForm>
        )}
      </form>
    </DialogContentTransition>
  );
}