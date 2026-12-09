'use server';
import { getServerApi } from '../_lib/api.server';
import { fromSafePromise } from 'neverthrow';
import type { CreateOwnerDto, UpdateOwnerDto } from '@zaminnegar/api-client';

function getErrorMessage(data: unknown, fallback: string): string {
  if (typeof data !== 'object' || data === null || !('message' in data)) {
    return fallback;
  }

  const { message } = data;
  if (typeof message === 'string') return message;
  if (
    Array.isArray(message) &&
    message.every((item) => typeof item === 'string')
  ) {
    return message.join('، ');
  }
  return fallback;
}

export async function createOwnerAction(value: CreateOwnerDto) {
  const response = await fromSafePromise(
    getServerApi().client.post('/owners', {
      body: {
        ...value,
      },
      withResponse: true,
    }),
  );
  if (response.isOk()) {
    if (!response.value.ok)
      return {
        success: false,
        message: getErrorMessage(response.value.data, 'خطا در ایجاد'),
      };
    return {
      success: true,
      message: 'با موفقیت ایجاد شد',
      data: response.value.data,
    };
  } else if (response.isErr()) {
    console.error(response.error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور',
    };
  }
}

export async function updateOwnerAction({
  id,
  value,
}: {
  id: string;
  value: UpdateOwnerDto;
}) {
  const response = await fromSafePromise(
    getServerApi().client.patch('/owners/{id}', {
      body: {
        ...value,
      },
      path: { id },
      withResponse: true,
    }),
  );
  if (response.isOk()) {
    if (!response.value.ok)
      return {
        success: false,
        message: getErrorMessage(response.value.data, 'خطا در به روز رسانی'),
      };
    return {
      success: true,
      message: 'با موفقیت به روز رسانی شد',
    };
  } else if (response.isErr()) {
    console.error(response.error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور',
    };
  }
}

export async function deleteOwnerAction(id: string) {
  const response = await fromSafePromise(
    getServerApi().client.delete('/owners/{id}', {
      path: { id },
      withResponse: true,
    }),
  );
  if (response.isOk()) {
    if (!response.value.ok)
      return {
        success: false,
        message: 'خطا در حذف',
      } as const;
    return {
      success: true,
      message: 'با موفقیت حذف شد',
    } as const;
  } else if (response.isErr()) {
    console.error(response.error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور',
    } as const;
  }
  return {
      success: false,
      message: 'خطایی رخ داده است',
    } as const;
}
