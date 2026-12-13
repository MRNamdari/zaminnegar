'use client';

import { useState, useTransition, type ComponentProps } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Map as MapIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'react-toastify';
import { z } from 'zod';
import { fa } from 'zod/locales';

import {
  LoginDto,
  OtpLoginRequestDto,
  type ProjectResponseDto as Project,
} from '@zaminnegar/api-client';

import { api } from '@/app/_lib/api.client';
import {
  useActiveProjectMutation,
  useLoginMethodsMutation,
  useLoginMutation,
  useRequestOtpLoginMutation,
  useVerifyOtpLoginMutation,
} from '@/app/features/auth/mutation';

import { useAppForm } from '../../form/hooks/form';
import AuthTransitionScreen from '../AuthTransitionScreen';
import ForgotPass from '../ForgotPass';
import SelectProject from '../SelectProject';

z.config(fa());

/* -------------------------------------------------------------------------- */
/*                                 Types/config                               */
/* -------------------------------------------------------------------------- */

type LoginStep = 'username' | 'password' | 'otp' | 'project';

interface LoginMethods {
  passwordAvailable: boolean;
  otpAvailable: boolean;
}

type LoginResult = Awaited<
  ReturnType<ReturnType<typeof useLoginMutation>['mutateAsync']>
>;

const CARD_TRANSITION = {
  type: 'spring',
  stiffness: 300,
  damping: 20,
} as const;

const SUBMIT_BUTTON: Record<
  Exclude<LoginStep, 'project'>,
  { label: string; loadingText: string }
> = {
  username: { label: 'ادامه', loadingText: 'در حال بررسی...' },
  password: { label: 'ورود', loadingText: 'در حال ورود...' },
  otp: { label: 'تأیید کد و ورود', loadingText: 'در حال تأیید...' },
};

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function LinkButton({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={`mt-4 w-full cursor-pointer text-start text-text underline ${className}`}
      {...props}
    />
  );
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export default function LoginForm() {
  const router = useRouter();
  const [isNavigationPending, startNavigation] = useTransition();

  const [step, setStep] = useState<LoginStep>('username');
  const [loginMethods, setLoginMethods] = useState<LoginMethods>();
  const [isForgotPassOpen, setIsForgotPassOpen] = useState(false);
  const [isSelectingProject, setIsSelectingProject] = useState(false);

  const loginMethodsMutation = useLoginMethodsMutation();
  const loginMutation = useLoginMutation();
  const requestOtpMutation = useRequestOtpLoginMutation();
  const verifyOtpMutation = useVerifyOtpLoginMutation();
  const activeProjectMutation = useActiveProjectMutation();

  // Fetched manually after a successful login
  const {
    data: projectsData,
    isLoading: isProjectsLoading,
    isError: isProjectsError,
    error: projectsError,
    refetch: refetchProjects,
  } = useQuery({ ...api.get('/projects').queryOptions, enabled: false });

  const { data: currentUser, refetch: refetchCurrentUser } = useQuery({
    ...api.get('/auth/me').queryOptions,
    enabled: false,
  });

  const projects = (projectsData?.items ?? []) as Project[];

  const isSubmitting =
    loginMethodsMutation.isPending ||
    loginMutation.isPending ||
    requestOtpMutation.isPending ||
    verifyOtpMutation.isPending;

  /* ------------------------------ Navigation ------------------------------ */

  const resetLoginState = () => {
    form.reset({ username: '', password: '', code: '' });
    setStep('username');
    setLoginMethods(undefined);
    setIsForgotPassOpen(false);
    setIsSelectingProject(false);

    loginMethodsMutation.reset();
    loginMutation.reset();
    requestOtpMutation.reset();
    verifyOtpMutation.reset();
    activeProjectMutation.reset();
  };

  // The user is passed in explicitly: reading `currentUser` from the closure
  // right after `refetchCurrentUser()` would give stale (undefined) data.
  const navigateToDashboard = (user: typeof currentUser) => {
    resetLoginState();
    startNavigation(() => {
      router.replace(user?.ownerId ? '/portal' : '/dashboard/map');
      router.refresh();
    });
  };

  /* --------------------------------- Auth --------------------------------- */

  const requestOtp = async (username: string) => {
    const result = await requestOtpMutation.mutateAsync(username);
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setStep('otp');
    toast.success('کد ورود ارسال شد');
  };

  const handleSuccessfulLogin = async (result: LoginResult) => {
    if (!result.success) {
      toast.error(result.message || 'ورود ناموفق بود');
      return;
    }

    toast.success('با موفقیت وارد شدید');

    const { data: user, isError } = await refetchCurrentUser();
    if (isError || !user) {
      toast.error('خطا در دریافت اطلاعات حساب');
      return;
    }

    if (user.activeProjectId) {
      navigateToDashboard(user);
      return;
    }

    const projectsResult = await refetchProjects();
    if (projectsResult.isError) {
      toast.error('خطا در دریافت پروژه‌ها');
      return;
    }
    setStep('project');
  };

  const submitUsername = async (rawUsername: string) => {
    const { username } = OtpLoginRequestDto.parse({ username: rawUsername });

    const result = await loginMethodsMutation.mutateAsync(username);
    if (!result.success) {
      toast.error(result.message);
      return;
    }

    const { passwordAvailable, otpAvailable } = result.methods;
    setLoginMethods(result.methods);

    if (passwordAvailable) {
      setStep('password');
    } else if (otpAvailable) {
      await requestOtp(username);
    } else {
      toast.error('روش ورود برای این حساب در دسترس نیست');
    }
  };

  const submitPassword = async (username: string, password: string) => {
    const payload = LoginDto.parse({ username, password });
    await handleSuccessfulLogin(await loginMutation.mutateAsync(payload));
  };

  const submitOtp = async (username: string, code: string) => {
    await handleSuccessfulLogin(
      await verifyOtpMutation.mutateAsync({ username, code }),
    );
  };

  const form = useAppForm({
    defaultValues: { username: '', password: '', code: '' },
    onSubmit: async ({ value }) => {
      try {
        switch (step) {
          case 'username':
            return await submitUsername(value.username);
          case 'password':
            return await submitPassword(value.username, value.password);
          case 'otp':
            return await submitOtp(value.username, value.code);
          case 'project':
            return;
        }
      } catch (error) {
        toast.error(getErrorMessage(error, 'خطایی هنگام ورود رخ داد'));
      }
    },
  });

  /* ------------------------------- Handlers ------------------------------- */

  const backToUsername = () => {
    setStep('username');
    setLoginMethods(undefined);
    form.setFieldValue('password', '');
    form.setFieldValue('code', '');
  };

  const switchToPassword = () => {
    form.setFieldValue('code', '');
    setStep('password');
  };

  const resendOtp = () => void requestOtp(form.getFieldValue('username'));

  const handleSelectProject = async (project: Project) => {
    setIsSelectingProject(true);
    try {
      await activeProjectMutation.mutateAsync({ projectId: project.id });
      navigateToDashboard(currentUser);
    } catch (error) {
      setIsSelectingProject(false);
      toast.error(getErrorMessage(error, 'خطا در انتخاب پروژه'));
    }
  };

  /* --------------------------------- Render -------------------------------- */

  if (isSelectingProject || isNavigationPending) {
    return (
      <AuthTransitionScreen
        title="زمین نگار"
        description="فضای کاری شما در حال بارگذاری است. لطفاً چند لحظه صبر کنید."
        screenReaderText="در حال ورود به نقشه، لطفاً منتظر بمانید"
      />
    );
  }

  const submitButton =
    step === 'project' ? undefined : SUBMIT_BUTTON[step];

  return (
    <motion.div
      dir="rtl"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={CARD_TRANSITION}
      className="relative flex w-125 flex-col items-center rounded-4xl bg-background px-8 py-12 shadow-2xl shadow-action-secondary"
    >
      <MapIcon
        aria-hidden
        className="size-14 rounded-3xl bg-action-primary stroke-action-secondary p-3"
      />

      <h1 className="mb-3 mt-5 text-4xl font-black text-text">زمین نگار</h1>
      <p className="font-medium">مدیریت هوشمند زمین‌های کشاورزی</p>

      {step !== 'project' && (
        <form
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
                    autoComplete="username webauthn"
                  />
                )}
              </form.AppField>
            )}

            {step === 'password' && (
              <form.AppField name="password">
                {(field) => (
                  <field.TextField
                    label="رمز عبور"
                    placeholder="رمز عبور خود را وارد کنید"
                    type="password"
                    required
                    autoComplete="current-password webauthn"
                  />
                )}
              </form.AppField>
            )}

            {step === 'otp' && (
              <form.AppField name="code">
                {(field) => (
                  <field.TextField
                    label="کد یکبار مصرف"
                    placeholder="کد ارسال‌شده را وارد کنید"
                    type="text"
                    required
                    autoComplete="one-time-code webauthn"
                  />
                )}
              </form.AppField>
            )}

            {submitButton && (
              <form.SubmitButton
                label={submitButton.label}
                loadingText={submitButton.loadingText}
                isLoading={isSubmitting}
              />
            )}
          </form.AppForm>
        </form>
      )}

      {step !== 'username' && step !== 'project' && (
        <LinkButton onClick={backToUsername}>بازگشت</LinkButton>
      )}

      {step === 'password' && (
        <>
          {loginMethods?.otpAvailable && (
            <LinkButton disabled={isSubmitting} onClick={resendOtp}>
              ورود با کد یکبار مصرف
            </LinkButton>
          )}
          <LinkButton onClick={() => setIsForgotPassOpen(true)}>
            رمزم را فراموش کردم
          </LinkButton>
        </>
      )}

      {step === 'otp' && (
        <>
          <LinkButton disabled={isSubmitting} onClick={resendOtp}>
            ارسال دوباره کد
          </LinkButton>
          {loginMethods?.passwordAvailable && (
            <LinkButton onClick={switchToPassword}>ورود با گذرواژه</LinkButton>
          )}
        </>
      )}

      {step === 'project' && (
        <SelectProject
          variant="step"
          open
          onOpenChange={() => setStep('username')}
          projects={projects}
          isLoading={isProjectsLoading}
          isError={isProjectsError}
          error={
            projectsError instanceof Error ? projectsError.message : undefined
          }
          onRetry={refetchProjects}
          onSelect={handleSelectProject}
        />
      )}

      <ForgotPass open={isForgotPassOpen} onOpenChange={setIsForgotPassOpen} />
    </motion.div>
  );
}
