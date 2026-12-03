'use server';

import {
  type AddMemberDto,
  TypedStatusError,
  type UpdateMemberDto,
} from '@zaminnegar/api-client';
import { getServerApi } from '@/app/_lib/api.server';

export async function addProjectMemberAction({
  projectId,
  value,
}: {
  projectId: string;
  value: AddMemberDto;
}) {
  try {
    const response = await getServerApi().client.post('/project/members', {
      query: { projectId },
      body: value,
      withResponse: true,
    });

    if (!response.ok) {
      console.error(
        'Add project member API error:',
        response.status,
        response.data,
      );
      return {
        success: false,
        message:
          response.status === 403
            ? 'شما مجوز افزودن عضو به این پروژه را ندارید.'
            : response.status === 404
              ? 'کاربر، نقش یا پروژه موردنظر پیدا نشد.'
              : response.status === 409
                ? 'این کاربر از قبل عضو پروژه است.'
                : 'خطا در افزودن عضو به پروژه.',
      } as const;
    }

    return { success: true, data: response.data } as const;
  } catch (error) {
    console.error('Add project member error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور هنگام افزودن عضو.',
    } as const;
  }
}

export async function updateProjectMemberAction({
  projectId,
  userId,
  value,
}: {
  projectId: string;
  userId: string;
  value: UpdateMemberDto;
}) {
  try {
    const response = await getServerApi().client.patch(
      '/project/members/{userId}',
      {
        path: { userId },
        query: { projectId },
        body: value,
        withResponse: true,
      },
    );

    if (!response.ok) {
      console.error(
        'Update project member API error:',
        response.status,
        response.data,
      );
      return {
        success: false,
        message:
          response.status === 403
            ? 'شما مجوز تغییر نقش این عضو را ندارید.'
            : response.status === 404
              ? 'عضو یا پروژه موردنظر پیدا نشد.'
              : response.status === 409
                ? 'امکان واگذاری این نقش به عضو وجود ندارد.'
                : 'خطا در تغییر نقش عضو پروژه.',
      } as const;
    }

    return { success: true, data: response.data } as const;
  } catch (error) {
    console.error('Update project member error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور هنگام تغییر نقش عضو.',
    } as const;
  }
}

export async function deleteProjectMemberAction({
  projectId,
  userId,
}: {
  projectId: string;
  userId: string;
}) {
  try {
    await getServerApi().client.delete('/project/members/{userId}', {
      path: { userId },
      query: { projectId },
      throwOnStatusError: true,
    });

    return { success: true } as const;
  } catch (error) {
    if (error instanceof TypedStatusError) {
      console.error(
        'Delete project member API error:',
        error.status,
        error.response.data,
      );
      return {
        success: false,
        message:
          error.status === 403
            ? 'شما مجوز حذف این عضو را ندارید.'
            : error.status === 404
              ? 'عضو یا پروژه موردنظر پیدا نشد.'
              : 'خطا در حذف عضو پروژه.',
      } as const;
    }

    console.error('Delete project member error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور هنگام حذف عضو.',
    } as const;
  }
}
