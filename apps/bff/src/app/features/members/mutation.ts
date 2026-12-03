'use client';

import { useMutation } from '@tanstack/react-query';
import {
  addProjectMemberAction,
  deleteProjectMemberAction,
  updateProjectMemberAction,
} from '@/app/actions/member.action';

export function useAddProjectMemberMutation() {
  return useMutation({
    mutationKey: ['project-member', 'add'],
    mutationFn: addProjectMemberAction,
  });
}

export function useUpdateProjectMemberMutation() {
  return useMutation({
    mutationKey: ['project-member', 'update'],
    mutationFn: updateProjectMemberAction,
  });
}

export function useDeleteProjectMemberMutation() {
  return useMutation({
    mutationKey: ['project-member', 'delete'],
    mutationFn: deleteProjectMemberAction,
  });
}
