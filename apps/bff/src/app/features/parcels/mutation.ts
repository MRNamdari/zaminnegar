'use client';

import { useMutation } from '@tanstack/react-query';
import {
  deleteParcelAction,
  updateParcelAction,
} from '@/app/actions/parcel.action';

export function useUpdateParcelMutation() {
  return useMutation({
    mutationKey: ['parcel', 'update'],
    mutationFn: updateParcelAction,
  });
}

export function useDeleteParcelMutation() {
  return useMutation({
    mutationKey: ['parcel', 'delete'],
    mutationFn: deleteParcelAction,
  });
}
