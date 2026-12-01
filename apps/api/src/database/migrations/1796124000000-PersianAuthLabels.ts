import type { MigrationInterface, QueryRunner } from 'typeorm';

type Translation = {
  resource: string;
  action: string;
  english: string;
  persian: string;
};

const DATA_RESOURCES = [
  { resource: 'boundary', english: 'boundary', persian: 'محدوده' },
  { resource: 'region', english: 'region', persian: 'منطقه' },
  { resource: 'block', english: 'block', persian: 'بلوک' },
  { resource: 'parcel', english: 'parcel', persian: 'قطعه' },
  { resource: 'owner', english: 'owner', persian: 'مالک' },
  { resource: 'ownership', english: 'ownership', persian: 'سهم مالکیت' },
] as const;

const CRUD_ACTIONS = [
  { action: 'create', english: 'create', persian: 'ایجاد' },
  { action: 'read', english: 'read', persian: 'مشاهده' },
  { action: 'update', english: 'update', persian: 'ویرایش' },
  { action: 'delete', english: 'delete', persian: 'حذف' },
] as const;

const PERMISSION_TRANSLATIONS: Translation[] = [
  { resource: 'project', action: 'create', english: 'Create projects (the creator becomes the owner)', persian: 'ایجاد پروژه (سازنده به‌عنوان مالک پروژه تعیین می‌شود)' },
  { resource: 'project', action: 'read', english: 'View a project', persian: 'مشاهدهٔ پروژه' },
  { resource: 'project', action: 'update', english: 'Edit a project', persian: 'ویرایش پروژه' },
  { resource: 'project', action: 'delete', english: 'Delete a project', persian: 'حذف پروژه' },
  { resource: 'project', action: 'manage', english: 'Every action on a project', persian: 'همهٔ دسترسی‌ها در پروژه' },
  ...DATA_RESOURCES.flatMap(({ resource, english, persian }) =>
    CRUD_ACTIONS.map((action) => ({
      resource,
      action: action.action,
      english: `${action.english} ${english} records`,
      persian: `${action.persian} ${persian}`,
    })),
  ),
  { resource: 'member', action: 'read', english: 'List the members of a project', persian: 'مشاهدهٔ اعضای پروژه' },
  { resource: 'member', action: 'invite', english: 'Add users to a project', persian: 'افزودن کاربر به پروژه' },
  { resource: 'member', action: 'update', english: 'Change the role of a member', persian: 'تغییر نقش یکی از اعضا' },
  { resource: 'member', action: 'delete', english: 'Remove members from a project', persian: 'حذف عضو از پروژه' },
  ...(['create', 'read', 'update', 'delete'] as const).map((action) => {
    const verb = CRUD_ACTIONS.find((item) => item.action === action)!;
    return {
      resource: 'role',
      action,
      english: `${verb.english} custom roles of a project`,
      persian: `${verb.persian} نقش سفارشی پروژه`,
    };
  }),
  { resource: 'role', action: 'manage', english: 'Every action on custom roles of a project', persian: 'مدیریت کامل نقش‌های سفارشی پروژه' },
  { resource: 'user', action: 'read', english: 'View any user account', persian: 'مشاهدهٔ حساب‌های کاربری' },
  { resource: 'user', action: 'update', english: 'Activate/deactivate accounts and set system roles', persian: 'فعال یا غیرفعال‌کردن حساب‌ها و تعیین نقش سامانه' },
];

const ROLE_TRANSLATIONS = [
  {
    name: 'superadmin',
    displayName: 'مدیر کل سامانه',
    english: 'Every permission on every project, and the only role that administers users',
    persian: 'دارای همهٔ دسترسی‌ها در همهٔ پروژه‌ها و تنها نقشی که می‌تواند کاربران را مدیریت کند',
  },
  {
    name: 'system_auditor',
    displayName: 'ناظر سامانه',
    english: 'Read-only access to every project and user',
    persian: 'دسترسی فقط‌خواندنی به همهٔ پروژه‌ها و کاربران',
  },
  {
    name: 'user',
    displayName: 'کاربر',
    english: 'Default role of every account: may create projects',
    persian: 'نقش پیش‌فرض هر حساب؛ امکان ایجاد پروژه',
  },
  {
    name: 'owner',
    displayName: 'مالک پروژه',
    english: 'Owns one project: everything, including its members, roles and deletion',
    persian: 'مالک یک پروژه با دسترسی کامل به داده‌ها، اعضا، نقش‌ها و حذف پروژه',
  },
  {
    name: 'manager',
    displayName: 'مدیر پروژه',
    english: 'Administers one project: its data, members and custom roles',
    persian: 'مدیریت داده‌ها، اعضا و نقش‌های سفارشی یک پروژه',
  },
  {
    name: 'editor',
    displayName: 'ویرایشگر داده‌ها',
    english: 'Creates and edits the data of one project',
    persian: 'ایجاد و ویرایش داده‌های یک پروژه',
  },
  {
    name: 'viewer',
    displayName: 'مشاهده‌گر',
    english: 'Read-only access to one project',
    persian: 'دسترسی فقط‌خواندنی به یک پروژه',
  },
] as const;

export class PersianAuthLabels1796124000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "roles" ADD COLUMN "display_name" text`);
    await this.updatePermissionDescriptions(queryRunner, 'persian');

    for (const role of ROLE_TRANSLATIONS) {
      await queryRunner.query(
        `UPDATE "roles" SET "display_name" = $2, "description" = $3
         WHERE "name" = $1 AND "is_system" = true AND "project_id" IS NULL`,
        [role.name, role.displayName, role.persian],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await this.updatePermissionDescriptions(queryRunner, 'english');

    for (const role of ROLE_TRANSLATIONS) {
      await queryRunner.query(
        `UPDATE "roles" SET "description" = $2
         WHERE "name" = $1 AND "is_system" = true AND "project_id" IS NULL`,
        [role.name, role.english],
      );
    }
    await queryRunner.query(`ALTER TABLE "roles" DROP COLUMN "display_name"`);
  }

  private async updatePermissionDescriptions(
    queryRunner: QueryRunner,
    language: 'english' | 'persian',
  ): Promise<void> {
    const parameters: string[] = [];
    const rows = PERMISSION_TRANSLATIONS.map((translation) => {
      const offset = parameters.length;
      parameters.push(
        translation.resource,
        translation.action,
        translation[language],
      );
      return `($${offset + 1}, $${offset + 2}, $${offset + 3})`;
    });

    await queryRunner.query(
      `UPDATE "permissions" AS permission
       SET "description" = translation.description
       FROM (VALUES ${rows.join(', ')}) AS translation(resource, action, description)
       WHERE permission.resource = translation.resource
         AND permission.action = translation.action`,
      parameters,
    );
  }
}
