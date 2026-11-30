'use server';
import { getServerApi } from '../_lib/api.server';
import { fromSafePromise } from 'neverthrow';
import type { CreateOwnerDto, UpdateOwnerDto } from '@zaminnegar/api-client';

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
        message: 'خطا در ایجاد',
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
        message: 'خطا در به روز رسانی',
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
