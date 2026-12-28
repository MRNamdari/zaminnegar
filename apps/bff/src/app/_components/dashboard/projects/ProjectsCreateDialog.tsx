'use client'

import { Plus } from 'lucide-react';
import { Dialog } from '../../Dialog';
import ProjectsCreateForm from './projects-forms/ProjectsCreateForm';
import { toast } from 'react-toastify';
import { useQueryClient } from '@tanstack/react-query';
import { useCreateProjectMutation } from '@/app/features/projects/mutation';
import { useState } from 'react';
import { api } from '@/app/_lib/api.client';

export default function ProjectsCreateDialog() {
  // Form State
  // Controls the form version to reset all fields after successful project creation.
  const [formKey, setFormKey] = useState(0);

  // Dialog State
  // Controls the visibility of the create project dialog.
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  // Query & Mutation
  // Provides access to the query cache and the project creation mutation.
  const queryClient = useQueryClient();
  const createProjectMutation = useCreateProjectMutation();
  const projectsQuery = api.get('/projects').queryOptions;

  // Handle Create Project
  // Creates a new project, refreshes the projects list, resets the form,
  // and closes the dialog after a successful operation.
  const handleCreateProject = async (value: {
    name: string;
    description?: string;
  }) => {
    try {
      await createProjectMutation.mutateAsync(value);

      await queryClient.invalidateQueries({
        queryKey: projectsQuery.queryKey,
      });

      setFormKey((prev) => prev + 1);
      setIsCreateDialogOpen(false);

      toast.success('پروژه با موفقیت ایجاد شد');
    } catch (error) {
      console.error('خطا در ایجاد پروژه:', error);

      toast.error('ایجاد پروژه با خطا مواجه شد');

      throw error;
    }
  };

  // Handle Open Create Dialog
  // Opens the dialog when the user clicks the add project button.
  const handleOpenCreateDialog = () => {
    setIsCreateDialogOpen(true);
  };

  // Handle Close Create Dialog
  // Closes the dialog when the user dismisses it.
  const handleCloseCreateDialog = (open: boolean) => {
    setIsCreateDialogOpen(open);
  };

  return (
    <>
      {/* Create Project Button */}
      <button
        type="button"
        title="افزودن پروژه"
        onClick={handleOpenCreateDialog}
        className="neu neu-interactive neu-light-top neu-depth-sm not-dark:neu-shadow-dark-lime-200 dark:neu-shadow-light-lime-600 p-4 rounded-full neu-surface-action-primary fixed left-4 bottom-15"
      >
        <Plus className="text-black-fixed" />
      </button>

      {/* Create Project Dialog */}
      <Dialog
        open={isCreateDialogOpen}
        onOpenChange={handleCloseCreateDialog}
        title="افزودن پروژه جدید"
        description="اطلاعات پروژه جدید را وارد کنید"
      >
        <ProjectsCreateForm key={formKey} onCreate={handleCreateProject} />
      </Dialog>
    </>
  );
}
