'use client';

import { useEffect, useState } from 'react';
import z from 'zod';
import {fa} from 'zod/locales';
z.config(fa())
import {
  RegisterUserDto,
  VerifyRegistrationDto,
  type RegisterUserDto as RegisterUser,
  type VerifyRegistrationDto as VerifyRegistration,
} from '@zaminnegar/api-client';
import { toast } from 'react-toastify';
import { useAppForm } from '@/app/_components/form/hooks/form';
import { useDialogFormId } from '@/app/_components/Dialog';

type ActionResult = { success: true } | { success: false; message: string };
type RegistrationStep = 'details' | 'verify';

interface MemberRegisterFormProps {
  isOpen: boolean;
  isRegistering: boolean;
  isVerifying: boolean;
  onRegister: (value: RegisterUser) => Promise<ActionResult>;
  onVerify: (value: VerifyRegistration) => Promise<ActionResult>;
  onComplete: () => void;
}

export default function MemberRegisterForm({
  isOpen,
  isRegistering,
  isVerifying,
  onRegister,
  onVerify,
  onComplete,
}: MemberRegisterFormProps) {
  const [step, setStep] = useState<RegistrationStep>('details');
  const [phoneToVerify, setPhoneToVerify] = useState('');
  const formId = useDialogFormId();

  const registrationForm = useAppForm({
    defaultValues: {
      username: '',
      password: '',
      phone: '',
    },
    validators: {
      onChange: RegisterUserDto,
      onSubmit: RegisterUserDto,
    },
    onSubmit: async ({ value }) => {
      const result = await onRegister(value);
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      setPhoneToVerify(value.phone);
      verificationForm.reset({ code: '' });
      setStep('verify');
      toast.info('کد تأیید به شماره تلفن واردشده ارسال شد.');
    },
  });

  const verificationForm = useAppForm({
    defaultValues: {
      code: '',
    },
    validators: {
      onChange: VerifyRegistrationDto.pick({ code: true }),
      onSubmit: VerifyRegistrationDto.pick({ code: true }),
    },
    onSubmit: async ({ value }) => {
      const payload = VerifyRegistrationDto.parse({
        phone: phoneToVerify,
        code: value.code,
      });
      const result = await onVerify(payload);
      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success('ثبت‌نام عضو با موفقیت انجام شد.');
      onComplete();
    },
  });

  useEffect(() => {
    if (isOpen) return;

    setStep('details');
    setPhoneToVerify('');
    registrationForm.reset({ username: '', password: '', phone: '' });
    verificationForm.reset({ code: '' });
  }, [isOpen, registrationForm, verificationForm]);

  return (
    <div dir="rtl">
      {step === 'details' ? (
        <form
          id={formId}
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void registrationForm.handleSubmit();
          }}
          className="space-y-5"
        >
          <registrationForm.AppField name="username">
            {(field) => (
              <field.TextField
                label="نام کاربری"
                placeholder="نام کاربری را وارد کنید"
                required
                disabled={isRegistering}
              />
            )}
          </registrationForm.AppField>

          <registrationForm.AppField name="password">
            {(field) => (
              <field.TextField
                label="رمز عبور"
                placeholder="حداقل ۱۰ نویسه"
                type="password"
                required
                disabled={isRegistering}
              />
            )}
          </registrationForm.AppField>

          <registrationForm.AppField name="phone">
            {(field) => (
              <field.TextField
                label="شماره تلفن"
                placeholder="09123456789"
                type="tel"
                required
                disabled={isRegistering}
              />
            )}
          </registrationForm.AppField>

          <registrationForm.AppForm>
            <registrationForm.SubmitButton
              label="ارسال کد تأیید"
              loadingText="در حال ارسال..."
              isLoading={isRegistering}
            />
          </registrationForm.AppForm>
        </form>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void verificationForm.handleSubmit();
          }}
          className="space-y-5"
        >
          <p className="text-sm text-text">
            کد ۶ رقمی ارسال‌شده به شماره{' '}
            <span dir="ltr">{phoneToVerify}</span> را وارد کنید.
          </p>

          <verificationForm.AppField name="code">
            {(field) => (
              <field.TextField
                label="کد تأیید"
                placeholder="کد ۶ رقمی"
                type="tel"
                required
                disabled={isVerifying}
              />
            )}
          </verificationForm.AppField>

          <verificationForm.AppForm>
            <button
              type="submit"
              disabled={isVerifying}
              className="w-full cursor-pointer rounded-lg bg-action-primary p-4 font-medium text-dark transition duration-300 hover:bg-action-primary-hover disabled:cursor-not-allowed disabled:bg-action-primary/50"
            >
              {isVerifying ? 'در حال تأیید...' : 'تأیید و ثبت‌نام'}
            </button>
          </verificationForm.AppForm>
          <button
            type="button"
            className="w-full cursor-pointer text-sm text-action-primary hover:text-action-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isVerifying}
            onClick={() => setStep('details')}
          >
            ویرایش اطلاعات
          </button>
        </form>
      )}
    </div>
  );
}
