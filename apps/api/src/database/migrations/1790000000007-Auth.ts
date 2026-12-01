import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Auth domain (authentication + RBAC): `roles`, `permissions`, `role_permissions`, `users`, `project_members`,
 * `sessions`, `otp_challenges`, the seeded permission definitions and the predefined roles.
 *
 * Model
 *   - Username + password + verified phone. One cookie session per user (`sessions.user_id` is unique); the project
 *     the user is working in is `sessions.active_project_id`.
 *   - `users.phone` / `users.secondary_phone`: E.164 Iranian mobiles. No number may be held twice, in either column
 *     (unique indexes + the `users_check_phones` trigger, which serialises concurrent claims with advisory locks).
 *   - Roles are system-level (predefined, `users.system_role_id`) or project-level. Predefined roles have no
 *     `project_id`; custom roles belong to exactly one project and are deleted with it.
 *   - `permissions` holds the global permission definitions; `role_permissions` references it.
 *
 * Invariants that foreign keys cannot express are enforced by triggers:
 *   - trg_project_members_check_role      a membership's role is a project role that is predefined or owned by that
 *                                         very project;
 *   - trg_users_check_system_role         a user's system role has scope `system`;
 *   - trg_role_permissions_check_grantable a project role never holds a system-only permission;
 *   - trg_roles_forbid_rescope            a role's scope, project and predefined flag never change;
 *   - trg_users_check_phones              see above.
 * They are created after the seed so that nothing the seed inserts is blocked or slowed by them.
 *
 * The first superadmin is created at application start from ADMIN_* configuration (see AuthService): no credential
 * is stored in a migration.
 */
export class Auth1790000000007 implements MigrationInterface {
  name = 'Auth1790000000007';

  async up(q: QueryRunner): Promise<void> {
    // ---- types -----------------------------------------------------------------------------------------------
    await q.query(`CREATE TYPE "public"."role_scope" AS ENUM('system', 'project')`);
    await q.query(
      `CREATE TYPE "public"."otp_purpose" AS ENUM('registration', 'password_reset', 'phone_change', 'secondary_phone_change')`,
    );

    // ---- roles -----------------------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "roles" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(100) NOT NULL,
        "description" text NOT NULL DEFAULT '',
        "scope" "public"."role_scope" NOT NULL,
        "is_system" boolean NOT NULL DEFAULT false,
        "project_id" uuid,
        CONSTRAINT "ck_roles__custom_roles_are_project_scoped" CHECK ("project_id" IS NULL OR ("scope" = 'project' AND NOT "is_system")),
        CONSTRAINT "pk_roles" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE UNIQUE INDEX "uq_roles__name_predefined" ON "roles" ("name") WHERE "project_id" IS NULL`);
    await q.query(
      `CREATE UNIQUE INDEX "uq_roles__project_id_name" ON "roles" ("project_id", "name") WHERE "project_id" IS NOT NULL`,
    );
    await q.query(`CREATE INDEX "ix_roles__project_id" ON "roles" ("project_id")`);
    await q.query(`
      ALTER TABLE "roles" ADD CONSTRAINT "fk_roles__project_id__projects"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);

    // ---- permissions -----------------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "permissions" (
        "resource" character varying(50) NOT NULL,
        "action" character varying(50) NOT NULL,
        "description" text NOT NULL DEFAULT '',
        "project_assignable" boolean NOT NULL DEFAULT false,
        CONSTRAINT "pk_permissions" PRIMARY KEY ("resource", "action")
      )`);

    // ---- role_permissions ------------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "role_permissions" (
        "role_id" uuid NOT NULL,
        "resource" character varying(50) NOT NULL,
        "action" character varying(50) NOT NULL,
        CONSTRAINT "pk_role_permissions" PRIMARY KEY ("role_id", "resource", "action")
      )`);
    await q.query(`
      ALTER TABLE "role_permissions" ADD CONSTRAINT "fk_role_permissions__role_id__roles"
      FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "role_permissions" ADD CONSTRAINT "fk_role_permissions__resource_action__permissions"
      FOREIGN KEY ("resource", "action") REFERENCES "permissions"("resource", "action") ON DELETE CASCADE ON UPDATE NO ACTION`);

    // ---- users -----------------------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "users" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "username" character varying(32) NOT NULL,
        "phone" character varying(13),
        "phone_verified_at" TIMESTAMP WITH TIME ZONE,
        "secondary_phone" character varying(13),
        "email" character varying(320),
        "password_hash" character varying(255),
        "is_active" boolean NOT NULL DEFAULT true,
        "failed_login_count" integer NOT NULL DEFAULT 0,
        "locked_until" TIMESTAMP WITH TIME ZONE,
        "system_role_id" uuid,
        CONSTRAINT "uq_users__username" UNIQUE ("username"),
        CONSTRAINT "uq_users__phone" UNIQUE ("phone"),
        CONSTRAINT "ck_users__username_format" CHECK ("username" ~ '^[a-z0-9_]{3,32}$'),
        CONSTRAINT "ck_users__phone_format" CHECK ("phone" IS NULL OR "phone" ~ '^\\+989[0-9]{9}$'),
        CONSTRAINT "ck_users__secondary_phone_format" CHECK ("secondary_phone" IS NULL OR "secondary_phone" ~ '^\\+989[0-9]{9}$'),
        CONSTRAINT "ck_users__phone_required_when_verified" CHECK ("phone_verified_at" IS NULL OR "phone" IS NOT NULL),
        CONSTRAINT "pk_users" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_users__system_role_id" ON "users" ("system_role_id")`);
    await q.query(`CREATE UNIQUE INDEX "uq_users__secondary_phone" ON "users" ("secondary_phone")`);
    await q.query(`
      ALTER TABLE "users" ADD CONSTRAINT "fk_users__system_role_id__roles"
      FOREIGN KEY ("system_role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);

    // ---- project_members -------------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "project_members" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "user_id" uuid NOT NULL,
        "project_id" uuid NOT NULL,
        "role_id" uuid NOT NULL,
        CONSTRAINT "pk_project_members" PRIMARY KEY ("user_id", "project_id")
      )`);
    await q.query(`CREATE INDEX "ix_project_members__project_id" ON "project_members" ("project_id")`);
    await q.query(`CREATE INDEX "ix_project_members__role_id" ON "project_members" ("role_id")`);
    await q.query(`
      ALTER TABLE "project_members" ADD CONSTRAINT "fk_project_members__user_id__users"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "project_members" ADD CONSTRAINT "fk_project_members__project_id__projects"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    // Deferred so that deleting a project can remove its members and its custom roles in one statement.
    await q.query(`
      ALTER TABLE "project_members" ADD CONSTRAINT "fk_project_members__role_id__roles"
      FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION DEFERRABLE INITIALLY DEFERRED`);

    // ---- sessions --------------------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "sessions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "token_hash" character varying(64) NOT NULL,
        "previous_token_hash" character varying(64),
        "rotated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "last_used_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "idle_expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "absolute_expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "active_project_id" uuid,
        "user_agent" character varying(500),
        "ip" character varying(45),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "uq_sessions__user_id" UNIQUE ("user_id"),
        CONSTRAINT "uq_sessions__token_hash" UNIQUE ("token_hash"),
        CONSTRAINT "pk_sessions" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_sessions__previous_token_hash" ON "sessions" ("previous_token_hash")`);
    await q.query(`CREATE INDEX "ix_sessions__idle_expires_at" ON "sessions" ("idle_expires_at")`);
    await q.query(`CREATE INDEX "ix_sessions__absolute_expires_at" ON "sessions" ("absolute_expires_at")`);
    await q.query(`CREATE INDEX "ix_sessions__active_project_id" ON "sessions" ("active_project_id")`);
    await q.query(`
      ALTER TABLE "sessions" ADD CONSTRAINT "fk_sessions__user_id__users"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "sessions" ADD CONSTRAINT "fk_sessions__active_project_id__projects"
      FOREIGN KEY ("active_project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);

    // ---- otp_challenges --------------------------------------------------------------------------------------
    await q.query(`
      CREATE TABLE "otp_challenges" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "subject_key" character varying(80) NOT NULL,
        "purpose" "public"."otp_purpose" NOT NULL,
        "user_id" uuid,
        "code_hash" character varying(64) NOT NULL,
        "attempts" integer NOT NULL DEFAULT 0,
        "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "consumed_at" TIMESTAMP WITH TIME ZONE,
        "ip" character varying(45),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "pk_otp_challenges" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_otp_challenges__subject_key_created_at" ON "otp_challenges" ("subject_key", "created_at")`);
    await q.query(`CREATE INDEX "ix_otp_challenges__ip_created_at" ON "otp_challenges" ("ip", "created_at")`);
    await q.query(`CREATE INDEX "ix_otp_challenges__created_at" ON "otp_challenges" ("created_at")`);
    // SET NULL, not CASCADE: deleting a pending registration must not erase the rate-limit history.
    await q.query(`
      ALTER TABLE "otp_challenges" ADD CONSTRAINT "fk_otp_challenges__user_id__users"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);

    // ---- seed: permission definitions ------------------------------------------------------------------------
    const DATA = ['boundary', 'region', 'block', 'parcel', 'owner', 'ownership'];
    const CRUD = ['create', 'read', 'update', 'delete'];
    type Def = { resource: string; action: string; description: string; projectAssignable: boolean };
    const defs: Def[] = [
      { resource: 'project', action: 'create', description: 'Create projects (the creator becomes the owner)', projectAssignable: false },
      { resource: 'project', action: 'read', description: 'View a project', projectAssignable: true },
      { resource: 'project', action: 'update', description: 'Edit a project', projectAssignable: true },
      { resource: 'project', action: 'delete', description: 'Delete a project', projectAssignable: true },
      { resource: 'project', action: 'manage', description: 'Every action on a project', projectAssignable: true },
      ...DATA.flatMap((resource) =>
        CRUD.map((action) => ({ resource, action, description: `${action} ${resource} records`, projectAssignable: true })),
      ),
      { resource: 'member', action: 'read', description: 'List the members of a project', projectAssignable: true },
      { resource: 'member', action: 'invite', description: 'Add users to a project', projectAssignable: true },
      { resource: 'member', action: 'update', description: 'Change the role of a member', projectAssignable: true },
      { resource: 'member', action: 'delete', description: 'Remove members from a project', projectAssignable: true },
      ...['create', 'read', 'update', 'delete', 'manage'].map((action) => ({
        resource: 'role',
        action,
        description: `${action === 'manage' ? 'Every action on' : action} custom roles of a project`,
        projectAssignable: true,
      })),
      { resource: 'user', action: 'read', description: 'View any user account', projectAssignable: false },
      { resource: 'user', action: 'update', description: 'Activate/deactivate accounts and set system roles', projectAssignable: false },
    ];
    for (const d of defs) {
      await q.query(
        `INSERT INTO "permissions" ("resource", "action", "description", "project_assignable") VALUES ($1, $2, $3, $4)`,
        [d.resource, d.action, d.description, d.projectAssignable],
      );
    }

    // ---- seed: predefined roles ------------------------------------------------------------------------------
    const pick = (pred: (d: Def) => boolean) => defs.filter(pred).map((d) => [d.resource, d.action] as const);
    const crudOf = (resources: string[], actions: string[] = CRUD) =>
      resources.flatMap((resource) => actions.map((action) => [resource, action] as const));
    const predefined: Array<{
      name: string;
      description: string;
      scope: 'system' | 'project';
      permissions: ReadonlyArray<readonly [string, string]>;
    }> = [
      { name: 'superadmin', description: 'Every permission on every project, and the only role that administers users', scope: 'system', permissions: pick(() => true) },
      { name: 'system_auditor', description: 'Read-only access to every project and user', scope: 'system', permissions: pick((d) => d.action === 'read') },
      { name: 'user', description: 'Default role of every account: may create projects', scope: 'system', permissions: [['project', 'create']] },
      { name: 'owner', description: 'Owns one project: everything, including its members, roles and deletion', scope: 'project', permissions: pick((d) => d.projectAssignable) },
      {
        name: 'manager',
        description: 'Administers one project: its data, members and custom roles',
        scope: 'project',
        permissions: [
          ...crudOf(['project'], ['read', 'update']),
          ...crudOf(DATA),
          ...crudOf(['role']),
          ['member', 'read'],
          ['member', 'invite'],
          ['member', 'update'],
          ['member', 'delete'],
        ],
      },
      {
        name: 'editor',
        description: 'Creates and edits the data of one project',
        scope: 'project',
        permissions: [
          ['project', 'read'],
          ['member', 'read'],
          ['role', 'read'],
          ...crudOf(DATA, ['create', 'read', 'update']),
          ...crudOf(['boundary', 'ownership'], ['delete']),
        ],
      },
      {
        name: 'viewer',
        description: 'Read-only access to one project',
        scope: 'project',
        permissions: crudOf(['project', ...DATA, 'member', 'role'], ['read']),
      },
    ];
    for (const role of predefined) {
      const rows = (await q.query(
        `INSERT INTO "roles" ("name", "description", "scope", "is_system") VALUES ($1, $2, $3, true) RETURNING "id"`,
        [role.name, role.description, role.scope],
      )) as Array<{ id: string }>;
      await q.query(
        `INSERT INTO "role_permissions" ("role_id", "resource", "action")
         SELECT $1, p.resource, p.action FROM unnest($2::text[], $3::text[]) AS p(resource, action)`,
        [rows[0].id, role.permissions.map(([r]) => r), role.permissions.map(([, a]) => a)],
      );
    }

    // ---- invariants that foreign keys cannot express (after the seed) ----------------------------------------
    await q.query(`
      CREATE OR REPLACE FUNCTION project_members_check_role() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE v_scope role_scope; v_project uuid;
      BEGIN
        SELECT scope, project_id INTO v_scope, v_project FROM roles WHERE id = NEW.role_id;
        IF v_scope IS DISTINCT FROM 'project' OR (v_project IS NOT NULL AND v_project <> NEW.project_id) THEN
          RAISE EXCEPTION 'role % cannot be assigned in project %', NEW.role_id, NEW.project_id
            USING ERRCODE = 'check_violation', DETAIL = 'ROLE_NOT_ASSIGNABLE';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_project_members_check_role BEFORE INSERT OR UPDATE OF role_id, project_id ON project_members
      FOR EACH ROW EXECUTE FUNCTION project_members_check_role()`);

    await q.query(`
      CREATE OR REPLACE FUNCTION users_check_system_role() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE v_scope role_scope;
      BEGIN
        IF NEW.system_role_id IS NOT NULL THEN
          SELECT scope INTO v_scope FROM roles WHERE id = NEW.system_role_id;
          IF v_scope IS DISTINCT FROM 'system' THEN
            RAISE EXCEPTION 'role % is not a system role', NEW.system_role_id
              USING ERRCODE = 'check_violation', DETAIL = 'ROLE_NOT_ASSIGNABLE';
          END IF;
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_users_check_system_role BEFORE INSERT OR UPDATE OF system_role_id ON users
      FOR EACH ROW EXECUTE FUNCTION users_check_system_role()`);

    await q.query(`
      CREATE OR REPLACE FUNCTION role_permissions_check_grantable() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE v_scope role_scope; v_assignable boolean;
      BEGIN
        SELECT scope INTO v_scope FROM roles WHERE id = NEW.role_id;
        SELECT project_assignable INTO v_assignable FROM permissions WHERE resource = NEW.resource AND action = NEW.action;
        IF v_scope = 'project' AND v_assignable IS DISTINCT FROM true THEN
          RAISE EXCEPTION 'permission %:% cannot be held by a project role', NEW.resource, NEW.action
            USING ERRCODE = 'check_violation', DETAIL = 'PERMISSION_NOT_GRANTABLE';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_role_permissions_check_grantable BEFORE INSERT OR UPDATE ON role_permissions
      FOR EACH ROW EXECUTE FUNCTION role_permissions_check_grantable()`);

    await q.query(`
      CREATE OR REPLACE FUNCTION roles_forbid_rescope() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF NEW.scope IS DISTINCT FROM OLD.scope OR NEW.project_id IS DISTINCT FROM OLD.project_id OR NEW.is_system IS DISTINCT FROM OLD.is_system THEN
          RAISE EXCEPTION 'the scope, project and predefined flag of a role cannot change'
            USING ERRCODE = 'check_violation', DETAIL = 'ROLE_SCOPE_IMMUTABLE';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_roles_forbid_rescope BEFORE UPDATE OF scope, project_id, is_system ON roles
      FOR EACH ROW EXECUTE FUNCTION roles_forbid_rescope()`);

    await q.query(`
      CREATE OR REPLACE FUNCTION users_check_phones() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE
        v_first text := LEAST(NEW.phone, NEW.secondary_phone);
        v_second text := GREATEST(NEW.phone, NEW.secondary_phone);
      BEGIN
        -- Always in the same order, so that transactions that swap numbers cannot deadlock.
        IF v_first IS NOT NULL THEN PERFORM pg_advisory_xact_lock(hashtextextended('phone:' || v_first, 0)); END IF;
        IF v_second IS NOT NULL AND v_second <> v_first THEN PERFORM pg_advisory_xact_lock(hashtextextended('phone:' || v_second, 0)); END IF;

        IF NEW.secondary_phone IS NOT NULL AND (
             NEW.secondary_phone = NEW.phone
             OR EXISTS (SELECT 1 FROM users WHERE id <> NEW.id AND phone = NEW.secondary_phone)) THEN
          RAISE EXCEPTION 'phone number % is already in use', NEW.secondary_phone
            USING ERRCODE = 'unique_violation', CONSTRAINT = 'uq_users__phones';
        END IF;
        IF NEW.phone IS NOT NULL AND EXISTS (SELECT 1 FROM users WHERE id <> NEW.id AND secondary_phone = NEW.phone) THEN
          RAISE EXCEPTION 'phone number % is already in use', NEW.phone
            USING ERRCODE = 'unique_violation', CONSTRAINT = 'uq_users__phones';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_users_check_phones BEFORE INSERT OR UPDATE OF phone, secondary_phone ON users
      FOR EACH ROW EXECUTE FUNCTION users_check_phones()`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TRIGGER IF EXISTS trg_users_check_phones ON users`);
    await q.query(`DROP TRIGGER IF EXISTS trg_roles_forbid_rescope ON roles`);
    await q.query(`DROP TRIGGER IF EXISTS trg_role_permissions_check_grantable ON role_permissions`);
    await q.query(`DROP TRIGGER IF EXISTS trg_users_check_system_role ON users`);
    await q.query(`DROP TRIGGER IF EXISTS trg_project_members_check_role ON project_members`);
    await q.query(`DROP FUNCTION IF EXISTS users_check_phones()`);
    await q.query(`DROP FUNCTION IF EXISTS roles_forbid_rescope()`);
    await q.query(`DROP FUNCTION IF EXISTS role_permissions_check_grantable()`);
    await q.query(`DROP FUNCTION IF EXISTS users_check_system_role()`);
    await q.query(`DROP FUNCTION IF EXISTS project_members_check_role()`);

    await q.query(`DROP TABLE "otp_challenges"`);
    await q.query(`DROP TABLE "sessions"`);
    await q.query(`DROP TABLE "project_members"`);
    await q.query(`DROP TABLE "users"`);
    await q.query(`DROP TABLE "role_permissions"`);
    await q.query(`DROP TABLE "permissions"`);
    await q.query(`DROP TABLE "roles"`);
    await q.query(`DROP TYPE "public"."otp_purpose"`);
    await q.query(`DROP TYPE "public"."role_scope"`);
  }
}
