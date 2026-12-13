'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';

import { FolderOpen, ArrowLeft, Plus } from 'lucide-react';

import {
  type CreateProjectDto,
  type ProjectResponseDto as Project,
} from '@zaminnegar/api-client';

import { easeInOut, motion } from 'motion/react';
import {
  Dialog,
  DialogContentTransition,
  DialogFooter,
} from '@/app/_components/Dialog';
import ProjectsCreateForm from '@/app/_components/dashboard/projects/projects-forms/ProjectsCreateForm';
import { useCreateProjectMutation } from '@/app/features/projects/mutation';
import { api } from '@/app/_lib/api.client';

interface SelectProjectProps {
  variant?: 'dialog' | 'step';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: Project[];
  activeProjectId?: string | null;
  isLoading: boolean;
  isError: boolean;
  error?: string;
  isSelecting?: boolean;
  onRetry: () => void | Promise<unknown>;
  onSelect: (project: Project) => void | Promise<void>;
}

export default function SelectProject({
  variant = 'dialog',
  open,
  onOpenChange,
  projects,
  activeProjectId,
  isLoading,
  isError,
  error,
  isSelecting = false,
  onRetry,
  onSelect,
}: SelectProjectProps) {
  const [showCreateProjectForm, setShowCreateProjectForm] = useState(false);
  const [createFormKey, setCreateFormKey] = useState(0);
  const queryClient = useQueryClient();
  const createProjectMutation = useCreateProjectMutation();
  const hasProjects = projects.length > 0;
  const canAddProject =
    !showCreateProjectForm && !isLoading && !isError && !hasProjects;
  const projectsQuery = api.get('/projects').queryOptions;

  const handleCreateProject = async (value: CreateProjectDto) => {
    try {
      await createProjectMutation.mutateAsync(value);
    } catch (error) {
      console.error('خطا در ایجاد پروژه:', error);
      toast.error('ایجاد پروژه با خطا مواجه شد');
      throw error;
    }

    toast.success('پروژه با موفقیت ایجاد شد');
    setCreateFormKey((key) => key + 1);

    try {
      await queryClient.invalidateQueries({
        queryKey: projectsQuery.queryKey,
      });
      await onRetry();
    } catch (error) {
      console.error('خطا در دریافت فهرست پروژه‌ها پس از ایجاد:', error);
      toast.error('پروژه ایجاد شد، اما دریافت فهرست پروژه‌ها ناموفق بود');
    }

    setShowCreateProjectForm(false);
  };

  const handleProjectDialogOpenChange = (isOpen: boolean) => {
    if (!isOpen) setShowCreateProjectForm(false);
    onOpenChange(isOpen);
  };

  const addProjectButton = (
    <button
      type="button"
      onClick={() => setShowCreateProjectForm(true)}
      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action-primary p-4 font-medium text-dark transition duration-300 hover:bg-action-primary-hover"
    >
      <Plus size={18} />
      <span>افزودن پروژه</span>
    </button>
  );

  const content = (
    <>
      <DialogContentTransition
        transitionKey={
          showCreateProjectForm ? 'create-project' : 'select-project'
        }
      >
        <div
          hidden={showCreateProjectForm}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          dir="rtl"
        >
          {isLoading && (
            <p className="col-span-full py-8 text-center text-sm font-medium text-text">
              در حال دریافت پروژه‌ها...
            </p>
          )}

          {!isLoading && isError && (
            <div className="col-span-full flex flex-col items-center gap-3 py-8 text-center">
              <p className="font-medium text-red-500">
                {error || 'خطا در دریافت پروژه‌ها'}
              </p>

              <button
                type="button"
                onClick={() => void onRetry()}
                className="text-sm text-text transition hover:text-primary hover:underline"
              >
                تلاش مجدد
              </button>
            </div>
          )}

          {!isLoading && !isError && !hasProjects && (
            <div className="col-span-full flex flex-col items-center gap-5 py-8">
              <p className="text-center font-medium text-text">
                هیچ پروژه‌ای برای شما ثبت نشده است.
              </p>
            </div>
          )}

          {!isLoading &&
            !isError &&
            projects.map((project) => {
              const isActive = project.id === activeProjectId;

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
                    delay: 0.5,
                  }}
                  key={project.id}
                  className={` group relative w-full overflow-hidden rounded-2xl p-5 text-right transition-all duration-300 ${
                    isActive
                      ? 'border border-border bg-action-secondary'
                      : 'bg-surface'
                  }`}
                >
                  <button
                    type="button"
                    disabled={isSelecting}
                    dir="ltr"
                    onClick={() => void onSelect(project)}
                    className="relative w-full cursor-pointer text-right disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
                          isActive
                            ? 'bg-primary text-white'
                            : 'bg-muted text-muted-foreground group-hover:bg-primary group-hover:-translate-x-2'
                        }`}
                      >
                        <ArrowLeft size={18} strokeWidth={2} />
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <h3
                          className={`truncate text-base font-bold transition-colors ${
                            isActive
                              ? 'text-white'
                              : 'text-foreground group-hover:text-primary'
                          }`}
                        >
                          {project.name}
                        </h3>
                      </div>
                      <div
                        className={`flex size-12 shrink-0 items-center justify-center rounded-2xl transition-all duration-300 ${
                          isActive
                            ? 'bg-surface text-text'
                            : 'bg-background-contrast text-surface'
                        }`}
                      >
                        <FolderOpen size={23} strokeWidth={1.8} />
                      </div>
                    </div>
                  </button>
                </motion.div>
              );
            })}
        </div>
        {canAddProject &&
          (variant === 'step' ? (
            <div className="mt-4">{addProjectButton}</div>
          ) : (
            <DialogFooter>{addProjectButton}</DialogFooter>
          ))}
        {showCreateProjectForm && (
          <ProjectsCreateForm
            key={createFormKey}
            onCreate={handleCreateProject}
            onCancel={() => setShowCreateProjectForm(false)}
          />
        )}
      </DialogContentTransition>
    </>
  );

  if (variant === 'step') {
    return (
      <section className="mt-10 w-full" dir="rtl">
        <header className="mb-6 text-right">
          <h2 className="text-lg font-semibold text-foreground">
            {showCreateProjectForm ? 'افزودن پروژه جدید' : 'پروژه‌های شما'}
          </h2>
          <p className="pt-2 text-sm leading-6 text-text">
            {showCreateProjectForm
              ? 'اطلاعات پروژه جدید را وارد کنید'
              : 'برای ادامه، پروژه موردنظر خود را انتخاب کنید.'}
          </p>
        </header>
        {content}
      </section>
    );
  }

  return (
    <Dialog
      className="max-h-150"
      open={open}
      onOpenChange={handleProjectDialogOpenChange}
      title={showCreateProjectForm ? 'افزودن پروژه جدید' : 'پروژه‌های شما'}
      description={
        showCreateProjectForm
          ? 'اطلاعات پروژه جدید را وارد کنید'
          : 'برای ادامه، پروژه موردنظر خود را انتخاب کنید.'
      }
    >
      {content}
    </Dialog>
  );
}
