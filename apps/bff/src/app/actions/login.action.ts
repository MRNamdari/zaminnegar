'use server';

import type {
  LoginDto,
  OtpDispatchResponseDto,
  OtpLoginVerifyDto,
  SessionResponseDto,
} from '@zaminnegar/api-client';
import { getServerApi } from '../_lib/api.server';

export type LoginResult =
  | { success: true; data: SessionResponseDto }
  | { success: false; status: number; message: string };

export interface LoginMethods {
  passwordAvailable: boolean;
  otpAvailable: boolean;
}

export type LoginMethodsResult =
  | { success: true; methods: LoginMethods }
  | { success: false; message: string };

/** Messages for the API's login error codes (`ErrorResponseDto.code`). */
const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'نام کاربری یا گذرواژه نادرست است',
  USER_INACTIVE: 'حساب کاربری شما غیرفعال شده است',
  PHONE_NOT_VERIFIED: 'شماره موبایل شما هنوز تأیید نشده است',
  INVALID_OTP: 'کد یکبار مصرف نادرست یا منقضی شده است',
  OTP_ATTEMPTS_EXCEEDED: 'تعداد تلاش‌های ناموفق بیش از حد مجاز است',
  OTP_COOLDOWN: 'کد اخیراً ارسال شده است؛ کمی صبر کنید',
  OTP_RATE_LIMITED: 'تعداد درخواست کد بیش از حد مجاز است',
};

function errorCode(body: unknown): string | undefined {
  return typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    typeof body.code === 'string'
    ? body.code
    : undefined;
}

function responseMessage(body: unknown, fallback: string): string {
  if (typeof body !== 'object' || body === null || !('message' in body)) {
    return fallback;
  }
  const { message } = body;
  if (typeof message === 'string') return message;
  if (
    Array.isArray(message) &&
    message.every((item) => typeof item === 'string')
  ) {
    return message.join('، ');
  }
  return fallback;
}

function authErrorMessage(body: unknown, fallback: string): string {
  const code = errorCode(body);
  return (code && MESSAGES[code]) || responseMessage(body, fallback);
}

export async function determineLoginMethodsAction(
  username: string,
): Promise<LoginMethodsResult> {
  const baseUrl = process.env.NEST_API_URL;
  if (!baseUrl) {
    return { success: false, message: 'ارتباط با سرور برقرار نشد.' };
  }

  try {
    const response = await fetch(
      `${baseUrl.replace(/\/+$/, '')}/auth/login/methods`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username }),
        cache: 'no-store',
      },
    );
    const body: unknown = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message: authErrorMessage(body, 'بررسی روش ورود ناموفق بود.'),
      };
    }

    if (
      typeof body !== 'object' ||
      body === null ||
      !('passwordAvailable' in body) ||
      typeof body.passwordAvailable !== 'boolean' ||
      !('otpAvailable' in body) ||
      typeof body.otpAvailable !== 'boolean'
    ) {
      return { success: false, message: 'پاسخ نامعتبر از سرور دریافت شد.' };
    }

    return {
      success: true,
      methods: {
        passwordAvailable: body.passwordAvailable,
        otpAvailable: body.otpAvailable,
      },
    };
  } catch (error) {
    console.error('Login methods lookup failed:', error);
    return { success: false, message: 'ارتباط با سرور برقرار نشد.' };
  }
}

/**
 * Signs in. The API answers with the session cookie; the server fetcher (`api.server.ts`) copies it onto this
 * action's response, so the browser stores it. The body carries no token.
 */
export async function loginAction(value: LoginDto): Promise<LoginResult> {
  try {
    const response = await getServerApi().client.post('/auth/login', {
      body: value,
      withResponse: true,
    });

    if (!response.ok) {
      const code = errorCode(response.data);

      return {
        success: false,
        status: response.status,
        message: (code && MESSAGES[code]) ||
          responseMessage(
            response.data,
            response.status === 400
              ? 'اطلاعات واردشده معتبر نیست'
              : 'ورود ناموفق بود. دوباره تلاش کنید.',
          ),
      };
    }

    return { success: true, data: response.data };
  } catch (error) {
    console.error('Login error:', error);

    return {
      success: false,
      status: 0,
      message: 'ارتباط با سرور برقرار نشد.',
    };
  }
}

export async function requestOtpLoginAction(
  username: string,
): Promise<
  | { success: true; data: OtpDispatchResponseDto }
  | { success: false; message: string }
> {
  try {
    const response = await getServerApi().client.post(
      '/auth/login/otp/request',
      {
        body: { username },
        withResponse: true,
      },
    );

    if (!response.ok) {
      return {
        success: false,
        message: authErrorMessage(
          response.data,
          'ارسال کد ورود ناموفق بود.',
        ),
      };
    }

    return { success: true, data: response.data };
  } catch (error) {
    console.error('OTP login request failed:', error);
    return { success: false, message: 'ارتباط با سرور برقرار نشد.' };
  }
}

export async function verifyOtpLoginAction(
  value: OtpLoginVerifyDto,
): Promise<LoginResult> {
  try {
    const response = await getServerApi().client.post(
      '/auth/login/otp/verify',
      {
        body: value,
        withResponse: true,
      },
    );

    if (!response.ok) {
      return {
        success: false,
        status: response.status,
        message: authErrorMessage(
          response.data,
          'ورود با کد ناموفق بود. دوباره تلاش کنید.',
        ),
      };
    }

    return { success: true, data: response.data };
  } catch (error) {
    console.error('OTP login verification failed:', error);
    return {
      success: false,
      status: 0,
      message: 'ارتباط با سرور برقرار نشد.',
    };
  }
}
