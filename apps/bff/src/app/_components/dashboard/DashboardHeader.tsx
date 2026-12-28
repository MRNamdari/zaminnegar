'use client';

import { CSSProperties, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  ChevronDown,
  FolderOpen,
  LogOut,
  UserRound,
  UserRoundCog,
} from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

import type {
  ProjectResponseDto as Project,
  UpdateUserProfileDto,
} from '@zaminnegar/api-client';
import { api } from '@/app/_lib/api.client';
import SelectProject from '@/app/_components/auth/SelectProject';
import {
  useActiveProjectMutation,
  useConfirmProfilePhoneMutation,
  useLogoutMutation,
  useUpdateProfileMutation,
} from '@/app/features/auth/mutation';
import ThemeToggle from '../ThemeToggle';
import { Dialog } from '@/app/_components/Dialog';
import AuthTransitionScreen from '@/app/_components/auth/AuthTransitionScreen';
import AccountUpdateForm from './account/AccountUpdateForm';
import { AnimatePresence, motion } from 'motion/react';
import type { Variants } from 'motion/react';

const dropdownVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.96,
    y: -8,
    filter: 'blur(4px)',
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.22,
      ease: [0.16, 1, 0.3, 1] as const,
      staggerChildren: 0.055,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: -5,
    filter: 'blur(3px)',
    transition: {
      duration: 0.15,
      ease: 'easeIn',
    },
  },
};

const menuItemVariants: Variants = {
  hidden: {
    opacity: 0,
    x: 8,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.18,
      ease: 'easeOut',
    },
  },
};

const pageTitles: Record<string, string> = {
  projects: 'پروژه‌ها',
  map: 'نقشه',
  owners: 'مالکین',
  regions: 'مناطق',
  blocks: 'بلوک‌ها',
  parcels: 'قطعات',
  documents: 'آپلود مدارک',
  'access-management': 'مدیریت دسترسی‌ها',
};

const detailPageTitles = {
  blocks: pageTitles.blocks,
  parcels: pageTitles.parcels,
  regions: pageTitles.regions,
  owners: pageTitles.owners,
};

type DetailType = keyof typeof detailPageTitles;

function isDetailType(segment: string): segment is DetailType {
  return Object.hasOwn(detailPageTitles, segment);
}

export default function DashboardHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isProjectDialogOpen, setIsProjectDialogOpen] = useState(false);
  const [isAccountDialogOpen, setIsAccountDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { data, isPending, isError } = useQuery(
    api.get('/auth/me').queryOptions,
  );
  const projectsQuery = api.get('/projects').queryOptions;
  const {
    data: projectsData,
    isPending: areProjectsPending,
    isError: areProjectsError,
    error: projectsError,
    refetch: refetchProjects,
  } = useQuery({
    ...projectsQuery,
    enabled: isProjectDialogOpen,
  });
  const activeProjectMutation = useActiveProjectMutation();
  const logoutMutation = useLogoutMutation();
  const updateProfileMutation = useUpdateProfileMutation();
  const confirmProfilePhoneMutation = useConfirmProfilePhoneMutation();

  const name = data?.username ?? 'کاربر';
  const projects: Project[] = projectsData?.items ?? [];

  const segments = pathname.split('/').filter(Boolean);
  const currentSegment = segments.at(-1);

  const detailType =
    segments.length === 3 &&
    segments[0] === 'dashboard' &&
    isDetailType(segments[1])
      ? segments[1]
      : null;
  const detailId = detailType ? segments[2] : '';

  const blockDetailQuery = useQuery({
    ...api.get('/blocks/{id}/detail', { path: { id: detailId } }).queryOptions,
    enabled: detailType === 'blocks',
  });
  const parcelDetailQuery = useQuery({
    ...api.get('/parcels/{id}/detail', { path: { id: detailId } }).queryOptions,
    enabled: detailType === 'parcels',
  });
  const regionDetailQuery = useQuery({
    ...api.get('/regions/{id}/detail', { path: { id: detailId } }).queryOptions,
    enabled: detailType === 'regions',
  });
  const ownerDetailQuery = useQuery({
    ...api.get('/owners/{id}', { path: { id: detailId } }).queryOptions,
    enabled: detailType === 'owners',
  });

  const detailQueries = {
    blocks: blockDetailQuery,
    parcels: parcelDetailQuery,
    regions: regionDetailQuery,
    owners: ownerDetailQuery,
  };
  const activeDetailQuery = detailType ? detailQueries[detailType] : undefined;
  const detailTitle = activeDetailQuery?.data?.name;
  const detailQueryError = activeDetailQuery?.error ?? null;

  const pageTitle =
    detailTitle ?? pageTitles[detailType ?? currentSegment ?? ''] ?? 'صفحه';

  const showBreadcrumb = pathname !== '/dashboard/projects';

  useEffect(() => {
    if (detailQueryError && detailType && detailId) {
      toast.error('دریافت عنوان جزئیات صفحه ناموفق بود', {
        toastId: `dashboard-header-${detailType}-${detailId}`,
      });
    }
  }, [detailId, detailQueryError, detailType]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !profileMenuRef.current?.contains(event.target)
      ) {
        setIsProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsProfileMenuOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectProject = async (project: Project) => {
    try {
      await activeProjectMutation.mutateAsync({ projectId: project.id });
      setIsProjectDialogOpen(false);
      setIsProfileMenuOpen(false);
      await queryClient.invalidateQueries();
      router.replace('/dashboard/map');
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'خطا در انتخاب پروژه',
      );
    }
  };

  const handleLogout = async () => {
    const startedAt = Date.now();
    setIsLoggingOut(true);

    try {
      const result = await logoutMutation.mutateAsync();
      if (!result.success) {
        setIsLoggingOut(false);
        toast.error(result.message || 'خروج از حساب کاربری انجام نشد');
        return;
      }

      queryClient.clear();
      setIsProfileMenuOpen(false);
      toast.success('با موفقیت از حساب کاربری خارج شدید');
      const remainingTransitionTime = Math.max(
        0,
        650 - (Date.now() - startedAt),
      );
      if (remainingTransitionTime > 0) {
        await new Promise((resolve) =>
          window.setTimeout(resolve, remainingTransitionTime),
        );
      }

      setIsLoggingOut(false);
      router.replace('/login');
      router.refresh();
    } catch (error) {
      setIsLoggingOut(false);
      toast.error(
        error instanceof Error ? error.message : 'خطا در خروج از حساب',
      );
    }
  };

  const handleUpdateProfile = async (value: UpdateUserProfileDto) => {
    if (!data) return;

    const result = await updateProfileMutation.mutateAsync({
      id: data.id,
      value,
    });

    if (!result.success) {
      throw new Error(result.message);
    }

    if (value.newPassword) {
      queryClient.clear();
      setIsAccountDialogOpen(false);
      toast.success(
        'رمز عبور با موفقیت تغییر کرد. لطفاً با رمز عبور جدید دوباره وارد شوید.',
      );
      router.replace('/login');
      router.refresh();
      return;
    }

    await queryClient.invalidateQueries({
      queryKey: api.get('/auth/me').queryOptions.queryKey,
    });
    setIsAccountDialogOpen(false);

    if (result.data.phoneChallenge || result.data.secondaryPhoneChallenge) {
      toast.success('اطلاعات ذخیره شد؛ کد تأیید شماره تلفن برایتان ارسال شد.');
    } else {
      toast.success('اطلاعات حساب کاربری با موفقیت ویرایش شد');
    }
  };

  const handleRequestPhoneUpdate = async (value: UpdateUserProfileDto) => {
    if (!data) {
      return {
        success: false as const,
        message: 'اطلاعات حساب کاربری در دسترس نیست.',
      };
    }

    return updateProfileMutation.mutateAsync({
      id: data.id,
      value,
    });
  };

  const handleConfirmPhoneUpdate = async (
    slot: 'primary' | 'secondary',
    phone: string,
    code: string,
  ) => {
    if (!data) return;

    const result = await confirmProfilePhoneMutation.mutateAsync({
      id: data.id,
      slot,
      phone,
      code,
    });
    if (!result.success) {
      throw new Error(result.message);
    }
  };

  const handleConfirmComplete = async (profilePatch: UpdateUserProfileDto) => {
    if (Object.keys(profilePatch).length > 0) {
      await handleUpdateProfile(profilePatch);
      return;
    }

    await queryClient.invalidateQueries({
      queryKey: api.get('/auth/me').queryOptions.queryKey,
    });
    setIsAccountDialogOpen(false);
    toast.success('شماره تلفن با موفقیت تأیید شد');
  };

  return (
    <div className="px-4 py-6 w-full flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div ref={profileMenuRef} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={isProfileMenuOpen}
            onClick={() => setIsProfileMenuOpen((open) => !open)}
            className="neu neu-depth-xs neu-surface-surface neu-interactive flex items-center cursor-pointer gap-2 rounded-full p-4"
          >
            <UserRound size={20} />
            <span className="font-medium text-sm hidden sm:block">
              {isPending
                ? 'در حال دریافت...'
                : isError
                  ? 'خطا در دریافت اطلاعات'
                  : name}
            </span>
            <ChevronDown
              size={20}
              className={`ml-2.5 transition-transform hidden sm:block ${isProfileMenuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <AnimatePresence>
            {isProfileMenuOpen && (
              <motion.div
                role="menu"
                dir="rtl"
                variants={dropdownVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                style={{ transformOrigin: 'top left' }}
                className="bg-background absolute left-0 top-full z-50 mt-2 min-w-52 overflow-hidden rounded-xl border border-border  p-1.5 shadow-xl"
              >
                {[
                  {
                    label: 'تعویض پروژه',
                    icon: FolderOpen,
                    onClick: () => {
                      setIsProfileMenuOpen(false);
                      setIsProjectDialogOpen(true);
                    },
                  },
                  {
                    label: 'حساب کاربری',
                    icon: UserRoundCog,
                    onClick: () => {
                      setIsProfileMenuOpen(false);
                      setIsAccountDialogOpen(true);
                    },
                  },
                ].map(({ label, icon: Icon, onClick }) => (
                  <motion.button
                    key={label}
                    type="button"
                    role="menuitem"
                    variants={menuItemVariants}
                    onClick={onClick}
                    className="flex w-full cursor-pointer font-semibold items-center gap-3 rounded-lg px-3 py-2.5 text-right text-sm transition hover:bg-surface-muted"
                  >
                    <Icon size={18} />
                    <span>{label}</span>
                  </motion.button>
                ))}

                <motion.button
                  type="button"
                  role="menuitem"
                  variants={menuItemVariants}
                  disabled={logoutMutation.isPending}
                  onClick={() => void handleLogout()}
                  className="flex w-full cursor-pointer font-semibold items-center gap-3 rounded-lg px-3 py-2.5 text-right text-sm text-action-error transition hover:bg-action-error/10 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogOut size={18} />
                  <span>
                    {logoutMutation.isPending ? 'در حال خروج...' : 'خروج'}
                  </span>
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button className="neu neu-depth-xs neu-surface-surface neu-interactive rounded-full">
          <div className=" flex items-center cursor-pointer rounded-full justify-center p-4 relative">
            <Bell size={20} />
          </div>
        </button>

        <ThemeToggle showLabel />
      </div>

      <div dir="rtl" className="flex flex-col justify-center">
        {showBreadcrumb && (
          <div className="bread-crumb flex items-center gap-2 text-sm">
            <a
              href="/dashboard/projects"
              className="transition duration-300 text-text/50 hover:text-text"
            >
              پروژه‌ها
            </a>

            <span>/</span>

            {detailType ? (
              <>
                <a
                  href={`/dashboard/${detailType}`}
                  className="transition duration-300 text-text/50 hover:text-text"
                >
                  {pageTitles[detailType]}
                </a>
                <span>/</span>
                <span className="text-foreground font-medium">{pageTitle}</span>
              </>
            ) : (
              <span className="text-foreground font-medium">{pageTitle}</span>
            )}
          </div>
        )}

        <h1 className="mt-1 font-semibold text-2xl">{pageTitle}</h1>
      </div>

      <SelectProject
        open={isProjectDialogOpen}
        onOpenChange={setIsProjectDialogOpen}
        projects={projects}
        activeProjectId={data?.activeProjectId}
        isLoading={areProjectsPending}
        isError={areProjectsError}
        error={
          projectsError instanceof Error ? projectsError.message : undefined
        }
        isSelecting={activeProjectMutation.isPending}
        onRetry={refetchProjects}
        onSelect={handleSelectProject}
      />

      {data && (
        <Dialog
          open={isAccountDialogOpen}
          onOpenChange={setIsAccountDialogOpen}
          title="حساب کاربری"
          description="اطلاعات حساب کاربری خود را ویرایش کنید."
          className="max-h-150"
        >
          <AccountUpdateForm
            key={isAccountDialogOpen ? 'account-open' : 'account-closed'}
            user={data}
            isOpen={isAccountDialogOpen}
            isSubmitting={
              updateProfileMutation.isPending ||
              confirmProfilePhoneMutation.isPending
            }
            onUpdate={handleUpdateProfile}
            onRequestPhoneUpdate={handleRequestPhoneUpdate}
            onConfirmPhoneUpdate={handleConfirmPhoneUpdate}
            onConfirmComplete={handleConfirmComplete}
          />
        </Dialog>
      )}

      {isLoggingOut && (
        <AuthTransitionScreen
          title="در حال خروج از حساب"
          description="در حال بازگشت به صفحه ورود هستید. لطفاً چند لحظه صبر کنید."
          screenReaderText="در حال خروج از حساب و بازگشت به صفحه ورود"
        />
      )}
    </div>
  );
}
