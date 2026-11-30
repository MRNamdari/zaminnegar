'use client';

import { useMutation } from '@tanstack/react-query';
import {
  createProjectRoleAction,
  deleteProjectRoleAction,
  updateProjectRoleAction,
} from '@/app/actions/role.action';

export function useCreateProjectRoleMutation() {
  return useMutation({
    mutationKey: ['project-role', 'create'],
    mutationFn: createProjectRoleAction,
  });
}

export function useUpdateProjectRoleMutation() {
  return useMutation({
    mutationKey: ['project-role', 'update'],
    mutationFn: updateProjectRoleAction,
  });
}

export function useDeleteProjectRoleMutation() {
  return useMutation({
    mutationKey: ['project-role', 'delete'],
    mutationFn: deleteProjectRoleAction,
  });
}
