'use client';

import { useMutation } from '@tanstack/react-query';
import {
  deleteRegionAction,
  updateRegionAction,
} from '@/app/actions/region.action';

export function useUpdateRegionMutation() {
  return useMutation({
    mutationKey: ['region', 'update'],
    mutationFn: updateRegionAction,
  });
}

export function useDeleteRegionMutation() {
  return useMutation({
    mutationKey: ['region', 'delete'],
    mutationFn: deleteRegionAction,
  });
}
