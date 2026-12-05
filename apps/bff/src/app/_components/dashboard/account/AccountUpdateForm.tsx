'use client';

import type {
  CurrentUserResponseDto,
  UpdateUserProfileResponseDto,
  UpdateUserProfileDto,
} from '@zaminnegar/api-client';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  DialogContentTransition,
  DialogFooter,
  useDialogFormId,
} from '@/app/_components/Dialog';
import { useAppForm } from '@/app/_components/form/hooks/form';

interface AccountUpdateFormProps {
  user: CurrentUserResponseDto;
  isOpen: boolean;
  isSubmitting: boolean;
  onUpdate: (value: UpdateUserProfileDto) => void | Promise<void>;
  onRequestPhoneUpdate: (
    value: UpdateUserProfileDto,
  ) => Promise<
    | { success: true; data: UpdateUserProfileResponseDto }
    | { success: false; message: string }
  >;
  onConfirmPhoneUpdate: (
    slot: 'primary' | 'secondary',
    phone: string,
    code: string,
  ) => Promise<void>;
  onConfirmComplete: (profilePatch: UpdateUserProfileDto) => Promise<void>;
}

type AccountStep = 'details' | 'verify';

export default function AccountUpdateForm({
  user,
  isOpen,
  isSubmitting,
  onUpdate,
  onRequestPhoneUpdate,
  onConfirmPhoneUpdate,
  onConfirmComplete,
}: AccountUpdateFormProps) {
  const formId = useDialogFormId();
  const [step, setStep] = useState<AccountStep>('details');
  const [pendingPrimaryPhone, setPendingPrimaryPhone] = useState<string | null>(
    null,
  );
  const [pendingSecondaryPhone, setPendingSecondaryPhone] = useState<
    string | null
  >(null);
  const [profilePatch, setProfilePatch] = useState<UpdateUserProfileDto>({});

  const profileForm = useAppForm({
    defaultValues: {
      username: user.username,
      email: user.email ?? '',
      phone: user.phone,
      secondaryPhone: user.secondaryPhone ?? '',
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
    onSubmit: async ({ value }) => {
      try {
        const patch: UpdateUserProfileDto = {};

        if (
          value.newPassword !== value.confirmNewPassword &&
          (value.newPassword || value.confirmNewPassword)
        ) {
          toast.error('گذرواژه جدید و تأیید آن با یکدیگر مطابقت ندارند.');
          return;
        }
        if (
          value.newPassword &&
          (value.newPassword.length < 10 || value.newPassword.length > 128)
        ) {
          throw new Error('رمز عبور جدید باید بین ۱۰ تا ۱۲۸ نویسه باشد.');
        }
        if (value.newPassword && !value.currentPassword) {
          throw new Error('برای تغییر رمز عبور، رمز عبور فعلی الزامی است.');
        }

        if (value.username !== user.username) patch.username = value.username;
        if ((value.email || null) !== user.email) {
          patch.email = value.email ? value.email : null;
        }
        if (value.newPassword) {
          patch.newPassword = value.newPassword;
          patch.currentPassword = value.currentPassword;
        }
        if (
          value.secondaryPhone === '' &&
          user.secondaryPhone !== null &&
          value.currentPassword
        ) {
          patch.currentPassword = value.currentPassword;
        }

        const phonePatch: UpdateUserProfileDto = {};
        if (value.phone !== user.phone) phonePatch.phone = value.phone;
        if ((value.secondaryPhone || null) !== user.secondaryPhone) {
          phonePatch.secondaryPhone = value.secondaryPhone
            ? value.secondaryPhone
            : null;
        }

        if (Object.keys(phonePatch).length > 0) {
          const phoneRequestPatch: UpdateUserProfileDto = { ...phonePatch };
          if (phoneRequestPatch.secondaryPhone === null) {
            if (!value.currentPassword) {
              throw new Error(
                'برای حذف شماره تلفن دوم، رمز عبور فعلی الزامی است.',
              );
            }
            phoneRequestPatch.currentPassword = value.currentPassword;
          }

          setProfilePatch(patch);
          const result = await onRequestPhoneUpdate(phoneRequestPatch);
          if (!result.success) throw new Error(result.message);

          const primaryPending =
            phonePatch.phone && result.data.phoneChallenge
              ? value.phone
              : null;
          const secondaryPending =
            phonePatch.secondaryPhone !== undefined &&
            phonePatch.secondaryPhone !== null &&
            result.data.secondaryPhoneChallenge
              ? value.secondaryPhone
              : null;

          setPendingPrimaryPhone(primaryPending);
          setPendingSecondaryPhone(secondaryPending);

          if (primaryPending || secondaryPending) {
            setStep('verify');
            return;
          }

          await onUpdate(patch);
          return;
        }

        await onUpdate(patch);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : 'ویرایش اطلاعات حساب کاربری با خطا مواجه شد.',
        );
      }
    },
  });

  const verificationForm = useAppForm({
    defaultValues: {
      code: '',
    },
    onSubmit: async ({ value }) => {
      try {
        if (!/^\d{6}$/.test(value.code)) {
          throw new Error('کد تأیید باید ۶ رقم باشد.');
        }

        if (pendingPrimaryPhone) {
          await onConfirmPhoneUpdate(
            'primary',
            pendingPrimaryPhone,
            value.code,
          );
          setPendingPrimaryPhone(null);
          verificationForm.reset({ code: '' });

          if (pendingSecondaryPhone) return;
          await onConfirmComplete(profilePatch);
          return;
        }

        if (pendingSecondaryPhone) {
          await onConfirmPhoneUpdate(
            'secondary',
            pendingSecondaryPhone,
            value.code,
          );
          setPendingSecondaryPhone(null);
          await onConfirmComplete(profilePatch);
        }
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : 'تأیید شماره تلفن با خطا مواجه شد.',
        );
      }
    },
  });

  useEffect(() => {
    profileForm.reset({
      username: isOpen ? user.username : '',
      email: isOpen ? (user.email ?? '') : '',
      phone: isOpen ? user.phone : '',
      secondaryPhone: isOpen ? (user.secondaryPhone ?? '') : '',
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    });
  }, [profileForm, isOpen, user]);

  const phoneToVerify = pendingPrimaryPhone ?? pendingSecondaryPhone;

  return (
    <DialogContentTransition transitionKey={step}>
      {step === 'details' ? (
        <form
          id={formId}
          dir="rtl"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void profileForm.handleSubmit();
          }}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <profileForm.AppField name="username">
              {(field) => (
                <field.TextField
                  label="نام کاربری"
                  placeholder="نام کاربری"
                  required
                  disabled={isSubmitting}
                />
              )}
            </profileForm.AppField>

            <profileForm.AppField name="phone">
              {(field) => (
                <field.TextField
                  label="شماره تلفن اصلی"
                  placeholder="شماره جدید برای تأیید"
                  type="tel"
                  disabled={isSubmitting}
                />
              )}
            </profileForm.AppField>
          </div>

          <profileForm.AppField name="email">
            {(field) => (
              <field.TextField
                label="ایمیل"
                placeholder="example@email.com"
                type="email"
                disabled={isSubmitting}
              />
            )}
          </profileForm.AppField>

          <profileForm.AppField name="secondaryPhone">
            {(field) => (
              <field.TextField
                label="شماره تلفن دوم"
                placeholder="شماره تلفن دوم"
                type="tel"
                disabled={isSubmitting}
              />
            )}
          </profileForm.AppField>

          <profileForm.AppField name="currentPassword">
            {(field) => (
              <field.TextField
                label="گذرواژه فعلی"
                placeholder="گذرواژه فعلی"
                type="password"
                disabled={isSubmitting}
              />
            )}
          </profileForm.AppField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <profileForm.AppField name="newPassword">
              {(field) => (
                <field.TextField
                  label="گذرواژه جدید"
                  placeholder="حداقل ۱۰ کاراکتر"
                  type="password"
                  disabled={isSubmitting}
                />
              )}
            </profileForm.AppField>

            <profileForm.AppField name="confirmNewPassword">
              {(field) => (
                <field.TextField
                  label="تأیید گذرواژه جدید"
                  placeholder="گذرواژه جدید را دوباره وارد کنید"
                  type="password"
                  disabled={isSubmitting}
                />
              )}
            </profileForm.AppField>
          </div>

          <DialogFooter>
            <profileForm.AppForm>
              <profileForm.SubmitButton
                label="ذخیره تغییرات"
                isLoading={isSubmitting}
              />
            </profileForm.AppForm>
          </DialogFooter>
        </form>
      ) : (
        <form
          id={formId}
          dir="rtl"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void verificationForm.handleSubmit();
          }}
          className="space-y-5"
        >
          <p className="text-sm text-text">
            کد ۶ رقمی ارسال‌شده به شماره <span dir="ltr">{phoneToVerify}</span>{' '}
            را وارد کنید.
          </p>

          <verificationForm.AppField name="code">
            {(field) => (
              <field.TextField
                label="کد تأیید پیامکی"
                placeholder="کد ۶ رقمی"
                type="tel"
                required
                disabled={isSubmitting}
              />
            )}
          </verificationForm.AppField>

          <DialogFooter>
            <verificationForm.AppForm>
              <verificationForm.SubmitButton
                label="تأیید کد"
                loadingText="در حال تأیید..."
                isLoading={isSubmitting}
              />
            </verificationForm.AppForm>
          </DialogFooter>
        </form>
      )}
    </DialogContentTransition>
  );
}
