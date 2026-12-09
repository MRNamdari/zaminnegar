'use client';

import { useMutation } from '@tanstack/react-query';
import { logoutAction } from '@/app/actions/logout.action';
import {
  determineLoginMethodsAction,
  loginAction,
  requestOtpLoginAction,
  verifyOtpLoginAction,
} from '@/app/actions/login.action';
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
  OtpLoginVerifyDto,
  RegisterUserDto,
  VerifyRegistrationDto,
} from '@zaminnegar/api-client';

export function useLoginMutation() {
  return useMutation({
    mutationKey: ['auth', 'login'],
    mutationFn: (value: LoginDto) => loginAction(value),
  });
}

export function useLoginMethodsMutation() {
  return useMutation({
    mutationKey: ['auth', 'login-methods'],
    mutationFn: determineLoginMethodsAction,
  });
}

export function useRequestOtpLoginMutation() {
  return useMutation({
    mutationKey: ['auth', 'otp-login-request'],
    mutationFn: requestOtpLoginAction,
  });
}

export function useVerifyOtpLoginMutation() {
  return useMutation({
    mutationKey: ['auth', 'otp-login-verify'],
    mutationFn: (value: OtpLoginVerifyDto) => verifyOtpLoginAction(value),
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
