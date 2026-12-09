'use client';

import { useState, useTransition } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import z from 'zod';
import { fa } from 'zod/locales';

import { Map } from 'lucide-react';
import { toast } from 'react-toastify';

import { easeInOut, motion } from 'motion/react';

import {
  LoginDto,
  OtpLoginRequestDto,
  type ProjectResponseDto as Project,
} from '@zaminnegar/api-client';

import { useAppForm } from '../../form/hooks/form';

import {
  useLoginMethodsMutation,
  useLoginMutation,
  useActiveProjectMutation,
  useRequestOtpLoginMutation,
  useVerifyOtpLoginMutation,
} from '@/app/features/auth/mutation';

import { api } from '@/app/_lib/api.client';

import SelectProject from '../SelectProject';
import AuthTransitionScreen from '../AuthTransitionScreen';
import ForgotPass from '../ForgotPass';

type LoginStep = 'username' | 'password' | 'otp';

z.config(fa());

export default function LoginForm() {
  const router = useRouter();

  const [step, setStep] = useState<LoginStep>('username');
  const [loginMethods, setLoginMethods] = useState<{
    passwordAvailable: boolean;
    otpAvailable: boolean;
  }>();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isForgotPassOpen, setIsForgotPassOpen] = useState(false);
  const [isSelectingProject, setIsSelectingProject] = useState(false);
  const [isNavigationPending, startNavigation] = useTransition();

  const loginMethodsMutation = useLoginMethodsMutation();
  const loginMutation = useLoginMutation();
  const requestOtpMutation = useRequestOtpLoginMutation();
  const verifyOtpMutation = useVerifyOtpLoginMutation();
  const activeProjectMutation = useActiveProjectMutation();

  // دریافت پروژه‌های کاربر
  const { data, isLoading, isError, error, refetch } = useQuery({
    ...api.get('/projects').queryOptions,
    enabled: false,
  });
  const { refetch: refetchCurrentUser } = useQuery({
    ...api.get('/auth/me').queryOptions,
    enabled: false,
  });

  const projects: Project[] = (data?.items ?? []) as Project[];

  const isSubmitting =
    loginMethodsMutation.isPending ||
    loginMutation.isPending ||
    requestOtpMutation.isPending ||
    verifyOtpMutation.isPending;

  const requestOtp = async (username: string) => {
    const result = await requestOtpMutation.mutateAsync(username);
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setStep('otp');
    toast.success('کد ورود ارسال شد');
  };

  const form = useAppForm({
    defaultValues: {
      username: '',
      password: '',
      code: '',
    },
    onSubmit: async ({ value }) => {
      try {
        if (step === 'username') {
          const { username } = OtpLoginRequestDto.parse({
            username: value.username,
          });

          const result = await loginMethodsMutation.mutateAsync(username);
          if (!result.success) {
            toast.error(result.message);
            return;
          }

          setLoginMethods(result.methods);
          if (
            !result.methods.passwordAvailable &&
            !result.methods.otpAvailable
          ) {
            toast.error('روش ورود برای این حساب در دسترس نیست');
            return;
          }

          if (result.methods.passwordAvailable) {
            setStep('password');
          } else {
            await requestOtp(username);
          }
          return;
        }

        if (step === 'password') {
          const payload = LoginDto.parse({
            username: value.username,
            password: value.password,
          });
          await handleSuccessfulLogin(
            await loginMutation.mutateAsync(payload),
          );
          return;
        }

        const payload = {
          username: value.username,
          code: value.code,
        };
        await handleSuccessfulLogin(
          await verifyOtpMutation.mutateAsync(payload),
        );
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : 'خطایی هنگام ورود رخ داد',
        );
      }
    },
  });

  const resetLoginState = () => {
    form.reset({ username: '', password: '', code: '' });
    setStep('username');
    setLoginMethods(undefined);
    setIsDialogOpen(false);
    setIsForgotPassOpen(false);
    setIsSelectingProject(false);
    loginMethodsMutation.reset();
    loginMutation.reset();
    requestOtpMutation.reset();
    verifyOtpMutation.reset();
    activeProjectMutation.reset();
  };

  const navigateToDashboard = () => {
    resetLoginState();
    startNavigation(() => {
      router.replace('/map');
      router.refresh();
    });
  };

  const handleSuccessfulLogin = async (
    result: Awaited<ReturnType<typeof loginMutation.mutateAsync>>,
  ) => {
    if (!result.success) {
      toast.error(result.message || 'ورود ناموفق بود');
      return;
    }

    toast.success('با موفقیت وارد شدید');
    const currentUserResult = await refetchCurrentUser();
    if (currentUserResult.isError || !currentUserResult.data) {
      toast.error('خطا در دریافت اطلاعات حساب');
      return;
    }

    if (currentUserResult.data.activeProjectId) {
      navigateToDashboard();
      return;
    }

    const projectsResult = await refetch();
    if (projectsResult.isError) {
      toast.error('خطا در دریافت پروژه‌ها');
      return;
    }
    setIsDialogOpen(true);
  };

  const backToUsername = () => {
    setStep('username');
    setLoginMethods(undefined);
    form.setFieldValue('password', '');
    form.setFieldValue('code', '');
  };

  // انتخاب و فعال‌سازی پروژه
  const handleSelectProject = async (project: Project) => {
    setIsSelectingProject(true);
    try {
      await activeProjectMutation.mutateAsync({
        projectId: project.id,
      });

      navigateToDashboard();
    } catch (error) {
      setIsSelectingProject(false);
      toast.error(
        error instanceof Error ? error.message : 'خطا در انتخاب پروژه',
      );
    }
  };

  // وضعیت انتظار هنگام فعال‌سازی پروژه
  if (isSelectingProject || isNavigationPending) {
    return (
      <AuthTransitionScreen
        title="زمین نگار"
        description="فضای کاری شما در حال بارگذاری است. لطفاً چند لحظه صبر کنید."
        screenReaderText="در حال ورود به نقشه، لطفاً منتظر بمانید"
      />
    );
  }

  return (
    <motion.div
      initial={{
        opacity: 0,
        scale: 0.95,
      }}
      animate={{
        scale: 1,
        opacity: 1,
      }}
      transition={{
        duration: 0.4,
        ease: easeInOut,
        damping: 20,
        stiffness: 300,
        type: 'spring',
        delay: 0,
      }}
      className="relative flex w-125 flex-col items-center rounded-4xl bg-background px-8 py-12 shadow-2xl shadow-action-secondary"
    >
      <Map className="flex size-14 items-center justify-center rounded-3xl bg-action-primary p-3 stroke-action-secondary" />

      <h1 className="mb-3 mt-5 text-4xl font-black text-text">زمین نگار</h1>

      <span className="font-medium">مدیریت هوشمند زمین‌های کشاورزی</span>

      <form
        dir="rtl"
        className="mt-10 flex w-full flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void form.handleSubmit();
        }}
      >
        <form.AppForm>
          {step === 'username' && (
            <form.AppField name="username">
              {(field) => (
                <field.TextField
                label="نام کاربری"
                placeholder="نام کاربری خود را وارد کنید"
                required
                autoComplete='username webauthn'
                />
              )}
            </form.AppField>
          )}

          {step === 'password' && (
            <>
              <form.AppField name="password">
                {(field) => (
                  <field.TextField
                    label="رمز عبور"
                    placeholder="رمز عبور خود را وارد کنید"
                    type="password"
                    required
                    autoComplete='current-password webauthn'
                  />
                )}
              </form.AppField>
              <form.SubmitButton
                label="ورود"
                loadingText="در حال ورود..."
                isLoading={isSubmitting}
              />
            </>
          )}

          {step === 'otp' && (
            <>
              <form.AppField name="code">
                {(field) => (
                  <field.TextField
                    label="کد یکبار مصرف"
                    placeholder="کد ارسال‌شده را وارد کنید"
                    type="text"
                    required
                    autoComplete='one-time-code webauthn'
                  />
                )}
              </form.AppField>
              <form.SubmitButton
                label="تأیید کد و ورود"
                loadingText="در حال تأیید..."
                isLoading={isSubmitting}
              />
            </>
          )}

          {step === 'username' && (
            <form.SubmitButton
              label="ادامه"
              loadingText="در حال بررسی..."
              isLoading={isSubmitting}
            />
          )}
        </form.AppForm>
      </form>

      {step !== 'username' && (
        <button
          type="button"
          className="mt-4 w-full cursor-pointer text-right text-text underline"
          onClick={backToUsername}
        >
          بازگشت
        </button>
      )}

      {step === 'password' && loginMethods?.otpAvailable && (
        <button
          type="button"
          className="mt-4 w-full cursor-pointer text-right text-text underline"
          disabled={isSubmitting}
          onClick={() => void requestOtp(form.getFieldValue('username'))}
        >
          ورود با کد یکبار مصرف
        </button>
      )}

      {step === 'otp' && (
        <>
          <button
            type="button"
            className="mt-4 w-full cursor-pointer text-right text-text underline"
            disabled={isSubmitting}
            onClick={() => void requestOtp(form.getFieldValue('username'))}
          >
            ارسال دوباره کد
          </button>
          {loginMethods?.passwordAvailable && (
            <button
              type="button"
              className="mt-4 w-full cursor-pointer text-right text-text underline"
              onClick={() => {
                form.setFieldValue('code', '');
                setStep('password');
              }}
            >
              ورود با گذرواژه
            </button>
          )}
        </>
      )}

      {step === 'password' && (
        <div
          className="mt-5 w-full cursor-pointer"
          dir="rtl"
          role="button"
          tabIndex={0}
          onClick={() => setIsForgotPassOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              setIsForgotPassOpen(true);
            }
          }}
        >
          گذرواژه خود را فراموش کرده‌ام.
        </div>
      )}

      {/* Project Selection */}
      <SelectProject
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        projects={projects}
        isLoading={isLoading}
        isError={isError}
        error={error instanceof Error ? error.message : undefined}
        onRetry={refetch}
        onSelect={handleSelectProject}
      />

      <ForgotPass
        open={isForgotPassOpen}
        onOpenChange={setIsForgotPassOpen}
      />
    </motion.div>
  );
}
