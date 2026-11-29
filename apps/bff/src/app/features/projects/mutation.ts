'use client';

import {
  createProjectAction,
  deleteProjectAction,
  updateProjectAction,
} from '@/app/actions/project.action';

import { useMutation } from '@tanstack/react-query';

export function useCreateProjectMutation() {
  return useMutation({
    mutationKey: ['project', 'create'],
    mutationFn: createProjectAction,
  });
}

export function useUpdateProjectMutation() {
  return useMutation({
    mutationKey: ['project', 'update'],
    mutationFn: updateProjectAction,
  });
}

export function useDeleteProjectMutation() {
  return useMutation({
    mutationKey: ['project', 'delete'],
    mutationFn: deleteProjectAction,
  });
}
