'use client';

import {
  createOwnerAction,
  deleteOwnerAction,
  updateOwnerAction,
} from '@/app/actions/owner.action';
import { useMutation } from '@tanstack/react-query';

export function useCreateOwnerMutation() {
  return useMutation({
    mutationKey: ['owner', 'create'],
    mutationFn: createOwnerAction,
  });
}
export function useUpdateOwnerMutation() {
  return useMutation({
    mutationKey: ['owner', 'update'],
    mutationFn: updateOwnerAction,
  });
}
export function useDeleteOwnerMutation() {
  return useMutation({
    mutationKey: ['owner', 'delete'],
    mutationFn: deleteOwnerAction,
  });
}
