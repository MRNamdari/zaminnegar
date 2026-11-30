'use client';

import { useMutation } from '@tanstack/react-query';
import {
  deleteBlockAction,
  updateBlockAction,
} from '@/app/actions/block.action';

export function useUpdateBlockMutation() {
  return useMutation({
    mutationKey: ['block', 'update'],
    mutationFn: updateBlockAction,
  });
}

export function useDeleteBlockMutation() {
  return useMutation({
    mutationKey: ['block', 'delete'],
    mutationFn: deleteBlockAction,
  });
}
