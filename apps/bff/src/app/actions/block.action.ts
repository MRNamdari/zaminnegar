'use server';

import {
  TypedStatusError,
  type UpdateBlockDto,
} from '@zaminnegar/api-client';
import { getServerApi } from '@/app/_lib/api.server';

interface CreateBlockInput {
  projectId: string;
  regionId: string;
  name: string;
  description?: string;
  status: 'active' | 'inactive';
  boundaryId?: string;
}

export async function createBlockAction(values: CreateBlockInput) {
  try {
    const response = await getServerApi().client.post('/blocks', {
      body: { ...values, description: values.description ?? '' },
      withResponse: true,
    });

    if (!response.ok) {
      console.error('Create block error:', response.status, response.data);

      return {
        success: false,
        message: 'خطا در ایجاد بلوک',
      };
    }

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    console.error('Create block error:', error);

    return {
      success: false,
      message: 'ارتباط با سرور برقرار نشد.',
    };
  }
}

export async function updateBlockAction({
  id,
  value,
}: {
  id: string;
  value: UpdateBlockDto;
}) {
  try {
    const response = await getServerApi().client.patch('/blocks/{id}', {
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
        'Update Block API Error:',
        error.status,
        error.response.data,
      );
      return {
        success: false,
        message:
          error.status === 409
            ? 'بلوکی با این نام در این پروژه وجود دارد.'
            : 'ویرایش بلوک با خطا مواجه شد',
      } as const;
    }

    console.error('Update Block Error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور',
    } as const;
  }
}

export async function deleteBlockAction(id: string) {
  try {
    const response = await getServerApi().client.delete('/blocks/{id}', {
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
        'Delete Block API Error:',
        error.status,
        error.response.data,
      );
      return {
        success: false,
        message:
          error.status === 409
            ? 'این بلوک هنوز شامل قطعه است و حذف نمی‌شود.'
            : 'حذف بلوک با خطا مواجه شد',
      } as const;
    }

    console.error('Delete Block Error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور',
    } as const;
  }
}
