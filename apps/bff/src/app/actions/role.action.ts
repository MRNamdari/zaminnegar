'use server';

import type {
  CreateRoleDto,
  UpdateRoleDto,
} from '@zaminnegar/api-client';
import { getServerApi } from '@/app/_lib/api.server';

interface ProjectRoleInput {
  projectId: string;
  value: CreateRoleDto;
}

interface ProjectRoleUpdateInput extends ProjectRoleInput {
  roleId: string;
}

function roleErrorMessage(status: number, operation: string): string {
  if (status === 403) return 'شما مجوز انجام این عملیات را ندارید.';
  if (status === 404) return 'پروژه یا نقش موردنظر پیدا نشد.';
  if (status === 409) {
    return operation === 'delete'
      ? 'این نقش هنوز به اعضایی اختصاص دارد و قابل حذف نیست.'
      : 'نقشی با این نام در پروژه وجود دارد یا امکان تغییر نقش پیش‌فرض نیست.';
  }
  if (status === 422) return 'یک یا چند دسترسی انتخاب‌شده قابل واگذاری نیست.';
  return `خطا در ${operation} نقش.`;
}

export async function createProjectRoleAction({
  projectId,
  value,
}: ProjectRoleInput) {
  try {
    const response = await getServerApi().client.post(
      '/project/roles',
      {
        query: { projectId },
        body: value,
        withResponse: true,
      },
    );

    if (!response.ok) {
      console.error('Create project role API error:', response.status, response.data);
      return {
        success: false,
        message: roleErrorMessage(response.status, 'ایجاد'),
      } as const;
    }

    return { success: true, data: response.data } as const;
  } catch (error) {
    console.error('Create project role error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور هنگام ایجاد نقش.',
    } as const;
  }
}

export async function updateProjectRoleAction({
  projectId,
  roleId,
  value,
}: ProjectRoleUpdateInput) {
  try {
    const response = await getServerApi().client.patch(
      '/project/roles/{roleId}',
      {
        path: { roleId },
        query: { projectId },
        body: value satisfies UpdateRoleDto,
        withResponse: true,
      },
    );

    if (!response.ok) {
      console.error('Update project role API error:', response.status, response.data);
      return {
        success: false,
        message: roleErrorMessage(response.status, 'ویرایش'),
      } as const;
    }

    return { success: true, data: response.data } as const;
  } catch (error) {
    console.error('Update project role error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور هنگام ویرایش نقش.',
    } as const;
  }
}

export async function deleteProjectRoleAction({
  projectId,
  roleId,
}: {
  projectId: string;
  roleId: string;
}) {
  try {
    const response = await getServerApi().client.delete(
      '/project/roles/{roleId}',
      {
        path: { roleId },
        query: { projectId },
        withResponse: true,
      },
    );

    if (!response.ok) {
      console.error('Delete project role API error:', response.status, response.data);
      return {
        success: false,
        message: roleErrorMessage(response.status, 'delete'),
      } as const;
    }

    return { success: true, data: response.data } as const;
  } catch (error) {
    console.error('Delete project role error:', error);
    return {
      success: false,
      message: 'خطا در برقراری ارتباط با سرور هنگام حذف نقش.',
    } as const;
  }
}
