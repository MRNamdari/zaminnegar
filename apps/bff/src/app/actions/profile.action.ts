'use server';

import {
  TypedStatusError,
  type UpdateUserProfileDto,
  type UpdateUserProfileResponseDto,
} from '@zaminnegar/api-client';
import { getServerApi } from '../_lib/api.server';

function getApiErrorMessage(data: unknown): string | undefined {
  if (typeof data !== 'object' || data === null || !('message' in data)) {
    return undefined;
  }

  const { message } = data;
  if (typeof message === 'string') return message;
  if (
    Array.isArray(message) &&
    message.every((item) => typeof item === 'string')
  ) {
    return message.join('، ');
  }

  return undefined;
}

function getRetryAfterSeconds(data: unknown): number | undefined {
  if (
    typeof data === 'object' &&
    data !== null &&
    'retryAfterSeconds' in data &&
    typeof data.retryAfterSeconds === 'number'
  ) {
    return data.retryAfterSeconds;
  }

  return undefined;
}

export async function updateProfileAction({
  id,
  value,
}: {
  id: string;
  value: UpdateUserProfileDto;
}) {
  try {
    const response = await getServerApi().client.patch(
      '/users/{id}/profile',
      {
        path: { id },
        body: value,
        withResponse: true,
        throwOnStatusError: true,
      },
    );

    return {
      success: true,
      data: response.data as UpdateUserProfileResponseDto,
    } as const;
  } catch (error) {
    if (error instanceof TypedStatusError) {
      console.error(
        'Update profile API error:',
        error.status,
        error.response.data,
      );
      const code =
        typeof error.response.data === 'object' &&
        error.response.data !== null &&
        'code' in error.response.data &&
        typeof error.response.data.code === 'string'
          ? error.response.data.code
          : undefined;
      const apiMessage = getApiErrorMessage(error.response.data);
      const retryAfterSeconds = getRetryAfterSeconds(error.response.data);

      return {
        success: false,
        message:
          code === 'OTP_COOLDOWN'
            ? `کد پیامکی اخیراً ارسال شده است. ${retryAfterSeconds ? `${retryAfterSeconds} ثانیه` : 'کمی'} دیگر دوباره تلاش کنید.`
            : code === 'OTP_RATE_LIMITED'
              ? `تعداد درخواست‌های کد پیامکی به سقف مجاز رسیده است. ${retryAfterSeconds ? `پس از ${Math.ceil(retryAfterSeconds / 60)} دقیقه` : 'بعداً'} دوباره تلاش کنید.`
              : code === 'INVALID_CURRENT_PASSWORD'
            ? 'رمز عبور فعلی نادرست است.'
            : code === 'CURRENT_PASSWORD_REQUIRED'
              ? 'برای تغییر رمز عبور یا حذف شماره دوم، رمز عبور فعلی الزامی است.'
              : code === 'USERNAME_TAKEN'
                ? 'این نام کاربری قبلاً ثبت شده است.'
                : code === 'PHONE_TAKEN'
                  ? 'این شماره قبلاً برای حساب دیگری ثبت شده است.'
                  : apiMessage || 'ویرایش اطلاعات حساب کاربری با خطا مواجه شد.',
      } as const;
    }

    console.error('Update profile error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور',
    } as const;
  }
}

export async function confirmProfilePhoneAction({
  id,
  slot,
  phone,
  code,
}: {
  id: string;
  slot: 'primary' | 'secondary';
  phone: string;
  code: string;
}) {
  try {
    const response = await getServerApi().client.post(
      slot === 'primary'
        ? '/users/{id}/phone/confirm'
        : '/users/{id}/secondary-phone/confirm',
      {
        path: { id },
        body: { phone, code },
        withResponse: true,
        throwOnStatusError: true,
      },
    );

    return {
      success: true,
      data: response.data,
    } as const;
  } catch (error) {
    if (error instanceof TypedStatusError) {
      const code =
        typeof error.response.data === 'object' &&
        error.response.data !== null &&
        'code' in error.response.data &&
        typeof error.response.data.code === 'string'
          ? error.response.data.code
          : undefined;

      return {
        success: false,
        message:
          code === 'INVALID_OTP'
            ? 'کد تأیید نادرست، منقضی یا قبلاً استفاده شده است.'
            : code === 'OTP_ATTEMPTS_EXCEEDED'
              ? 'تعداد تلاش‌های کد تأیید به پایان رسیده است.'
              : code === 'PHONE_TAKEN'
                ? 'این شماره قبلاً برای حساب دیگری ثبت شده است.'
                : 'تأیید شماره تلفن با خطا مواجه شد.',
      } as const;
    }

    console.error('Confirm profile phone error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور',
    } as const;
  }
}
