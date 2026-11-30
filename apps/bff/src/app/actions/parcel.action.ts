'use server';

import {
  TypedStatusError,
  type UpdateParcelDto,
} from '@zaminnegar/api-client';
import { getServerApi } from '@/app/_lib/api.server';

export async function updateParcelAction({
  id,
  value,
}: {
  id: string;
  value: UpdateParcelDto;
}) {
  try {
    const response = await getServerApi().client.patch('/parcels/{id}', {
      path: { id },
      body: value,
      withResponse: true,
    });

    return {
      success: true,
      data: response.data,
    } as const;
  } catch (error) {
    if (error instanceof TypedStatusError) {
      console.error(
        'Update Parcel API Error:',
        error.status,
        error.response.data,
      );
      return {
        success: false,
        message:
          error.status === 409
            ? 'قطعه‌ای با این نام در این پروژه وجود دارد.'
            : 'ویرایش قطعه با خطا مواجه شد',
      } as const;
    }

    console.error('Update Parcel Error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور',
    } as const;
  }
}

export async function deleteParcelAction(id: string) {
  try {
    const response = await getServerApi().client.delete('/parcels/{id}', {
      path: { id },
      withResponse: true,
    });

    return {
      success: true,
      data: response.data,
    } as const;
  } catch (error) {
    if (error instanceof TypedStatusError) {
      console.error(
        'Delete Parcel API Error:',
        error.status,
        error.response.data,
      );
      return {
        success: false,
        message: 'حذف قطعه با خطا مواجه شد',
      } as const;
    }

    console.error('Delete Parcel Error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور',
    } as const;
  }
}
