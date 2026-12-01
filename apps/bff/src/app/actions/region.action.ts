'use server';

import { TypedStatusError, type UpdateRegionDto } from '@zaminnegar/api-client';
import { getServerApi } from '../_lib/api.server';

export async function updateRegionAction({
  id,
  value,
}: {
  id: string;
  value: UpdateRegionDto;
}) {
  try {
    const response = await getServerApi().client.patch('/regions/{id}', {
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
        'Update Region API Error:',
        error.status,
        error.response.data,
      );
      return {
        success: false,
        message:
          error.status === 409
            ? 'منطقه‌ای با این نام در این پروژه وجود دارد.'
            : 'ویرایش منطقه با خطا مواجه شد',
      } as const;
    }

    console.error('Update Region Error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور',
    } as const;
  }
}

export async function deleteRegionAction(id: string) {
  try {
    const response = await getServerApi().client.delete('/regions/{id}', {
      path: { id },
      withResponse: true,
      throwOnStatusError: true,
    });

    return {
      success: true,
      data: response.data,
    } as const;
  } catch (error) {
    if (error instanceof TypedStatusError) {
      console.error(
        'Delete Region API Error:',
        error.status,
        error.response.data,
      );
      return {
        success: false,
        message:
          error.status === 409
            ? 'این منطقه هنوز شامل بلوک یا قطعه است و حذف نمی‌شود.'
            : 'حذف منطقه با خطا مواجه شد',
      } as const;
    }

    console.error('Delete Region Error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور',
    } as const;
  }
}
