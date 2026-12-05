'use server';

import type {
  RegisterUserDto,
  VerifyRegistrationDto,
} from '@zaminnegar/api-client';
import { fromSafePromise } from 'neverthrow';
import { getServerApi } from '@/app/_lib/api.server';

function getErrorCode(body: unknown): string | undefined {
  return typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    typeof body.code === 'string'
    ? body.code
    : undefined;
}

function getRegistrationErrorMessage(status: number, code?: string) {
  if (code === 'INVALID_OTP') return 'کد تأیید نامعتبر یا منقضی شده است.';
  if (status === 400) return 'اطلاعات واردشده معتبر نیست.';
  if (status === 401) return 'برای ثبت‌نام عضو باید وارد سامانه شوید.';
  if (status === 403) return 'شما مجوز ثبت‌نام عضو را ندارید.';
  if (status === 429) return 'تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.';
  return 'خطا در ثبت‌نام عضو. دوباره تلاش کنید.';
}

export async function registerMemberAction(value: RegisterUserDto) {
  const result = await fromSafePromise(
    Promise.resolve().then(() =>
      getServerApi().client.post('/auth/register', {
        body: value,
        withResponse: true,
      }),
    ),
  );

  if (result.isErr()) {
    console.error('Register member error:', result.error);
    return {
      success: false,
      message: 'ارتباط با سرور برقرار نشد.',
    } as const;
  }

  if (!result.value.ok) {
    console.error(
      'Register member API error:',
      result.value.status,
      result.value.data,
    );
    return {
      success: false,
      message: getRegistrationErrorMessage(
        result.value.status,
        getErrorCode(result.value.data),
      ),
    } as const;
  }

  return { success: true } as const;
}

export async function verifyMemberRegistrationAction(
  value: VerifyRegistrationDto,
) {
  const result = await fromSafePromise(
    Promise.resolve().then(() =>
      getServerApi().client.post('/auth/register/verify', {
        body: value,
        withResponse: true,
      }),
    ),
  );

  if (result.isErr()) {
    console.error('Verify member registration error:', result.error);
    return {
      success: false,
      message: 'ارتباط با سرور برقرار نشد.',
    } as const;
  }

  if (!result.value.ok) {
    console.error(
      'Verify member registration API error:',
      result.value.status,
      result.value.data,
    );
    return {
      success: false,
      message: getRegistrationErrorMessage(
        result.value.status,
        getErrorCode(result.value.data),
      ),
    } as const;
  }

  return { success: true } as const;
}
