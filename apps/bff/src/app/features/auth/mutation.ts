'use client';

import { useMutation } from '@tanstack/react-query';
import { logoutAction } from '@/app/actions/logout.action';
import { loginAction } from '@/app/actions/login.action';
import { setProject } from '@/app/actions/set-project.action';
import {
  registerMemberAction,
  verifyMemberRegistrationAction,
} from '@/app/actions/member-registration.action';
import {
  confirmProfilePhoneAction,
  updateProfileAction,
} from '@/app/actions/profile.action';
import type {
  LoginDto,
  RegisterUserDto,
  VerifyRegistrationDto,
} from '@zaminnegar/api-client';

export function useLoginMutation() {
  return useMutation({
    mutationKey: ['auth', 'login'],
    mutationFn: (value: LoginDto) => loginAction(value),
  });
}

export function useLogoutMutation() {
  return useMutation({
    mutationKey: ['auth', 'logout'],
    mutationFn: logoutAction,
  });
}

export function useActiveProjectMutation() {
  return useMutation({
    mutationKey: ['auth', 'projectId'],
    mutationFn: setProject,
  });
}

export function useRegisterMemberMutation() {
  return useMutation({
    mutationKey: ['auth', 'register-member'],
    mutationFn: (value: RegisterUserDto) => registerMemberAction(value),
  });
}

export function useVerifyMemberRegistrationMutation() {
  return useMutation({
    mutationKey: ['auth', 'verify-member-registration'],
    mutationFn: (value: VerifyRegistrationDto) =>
      verifyMemberRegistrationAction(value),
  });
}

export function useUpdateProfileMutation() {
  return useMutation({
    mutationKey: ['auth', 'update-profile'],
    mutationFn: updateProfileAction,
  });
}

export function useConfirmProfilePhoneMutation() {
  return useMutation({
    mutationKey: ['auth', 'confirm-profile-phone'],
    mutationFn: confirmProfilePhoneAction,
  });
}
