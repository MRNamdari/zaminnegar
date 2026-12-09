import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * `user_role_assignments` replaces both `project_members` (the role a user holds in a project) and
 * `users.system_role_id` (the one system role of a user):
 *
 *   scope = 'project'  project_id set    at most one per user and project
 *   scope = 'system'   project_id NULL   at most one per user
 *
 * Nothing is copied from the old structures (no backfill): existing memberships and system roles are dropped with
 * them. The superadmin is re-created / re-promoted at application start from the ADMIN_* settings, and every account
 * gets the default system role when its phone is verified.
 *
 * `trg_user_role_assignments_check_role` replaces `trg_project_members_check_role` and
 * `trg_users_check_system_role`: the role has the scope of the assignment and, in a project, is predefined or
 * owned by that very project.
 */
export class UserRoleAssignments1796124000003 implements MigrationInterface {
  name = 'UserRoleAssignments1796124000003';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE "user_role_assignments" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "role_id" uuid NOT NULL,
        "scope" "public"."role_scope" NOT NULL,
        "project_id" uuid,
        CONSTRAINT "ck_user_role_assignments__scope_matches_project" CHECK (("scope" = 'system' AND "project_id" IS NULL) OR ("scope" = 'project' AND "project_id" IS NOT NULL)),
        CONSTRAINT "pk_user_role_assignments" PRIMARY KEY ("id")
      )`);
    await q.query(`CREATE INDEX "ix_user_role_assignments__project_id" ON "user_role_assignments" ("project_id")`);
    await q.query(`CREATE INDEX "ix_user_role_assignments__role_id" ON "user_role_assignments" ("role_id")`);
    await q.query(
      `CREATE UNIQUE INDEX "uq_user_role_assignments__user_id__project_id" ON "user_role_assignments" ("user_id", "project_id") WHERE "project_id" IS NOT NULL`,
    );
    await q.query(
      `CREATE UNIQUE INDEX "uq_user_role_assignments__user_id__system" ON "user_role_assignments" ("user_id") WHERE "project_id" IS NULL`,
    );
    await q.query(`
      ALTER TABLE "user_role_assignments" ADD CONSTRAINT "fk_user_role_assignments__user_id__users"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await q.query(`
      ALTER TABLE "user_role_assignments" ADD CONSTRAINT "fk_user_role_assignments__project_id__projects"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    // Deferred so that deleting a project can remove its assignments and its custom roles in one statement.
    await q.query(`
      ALTER TABLE "user_role_assignments" ADD CONSTRAINT "fk_user_role_assignments__role_id__roles"
      FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION DEFERRABLE INITIALLY DEFERRED`);

    await q.query(`
      CREATE OR REPLACE FUNCTION user_role_assignments_check_role() RETURNS trigger LANGUAGE plpgsql AS $$
      DECLARE v_scope role_scope; v_project uuid;
      BEGIN
        SELECT scope, project_id INTO v_scope, v_project FROM roles WHERE id = NEW.role_id;
        IF v_scope IS DISTINCT FROM NEW.scope OR (NEW.scope = 'project' AND v_project IS NOT NULL AND v_project <> NEW.project_id) THEN
          RAISE EXCEPTION 'role % cannot be assigned with scope % in project %', NEW.role_id, NEW.scope, NEW.project_id
            USING ERRCODE = 'check_violation', DETAIL = 'ROLE_NOT_ASSIGNABLE';
        END IF;
        RETURN NEW;
      END $$`);
    await q.query(`
      CREATE TRIGGER trg_user_role_assignments_check_role BEFORE INSERT OR UPDATE OF role_id, project_id, scope ON user_role_assignments
      FOR EACH ROW EXECUTE FUNCTION user_role_assignments_check_role()`);

    // The structures that are replaced.
    await q.query(`DROP TRIGGER IF EXISTS trg_project_members_check_role ON project_members`);
    await q.query(`DROP TRIGGER IF EXISTS trg_users_check_system_role ON users`);
    await q.query(`DROP FUNCTION IF EXISTS project_members_check_role()`);
    await q.query(`DROP FUNCTION IF EXISTS users_check_system_role()`);
    await q.query(`DROP TABLE "project_members"`);
    await q.query(`ALTER TABLE "users" DROP CONSTRAINT "fk_users__system_role_id__roles"`);
    await q.query(`DROP INDEX "ix_users__system_role_id"`);
    await q.query(`ALTER TABLE "users" DROP COLUMN "system_role_id"`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "users" ADD "system_role_id" uuid`);
    await q.query(`CREATE INDEX "ix_users__system_role_id" ON "users" ("system_role_id")`);
    await q.query(`
      ALTER TABLE "users" ADD CONSTRAINT "fk_users__system_role_id__roles"
      FOREIGN KEY ("system_role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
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
    await q.query(`
      ALTER TABLE "project_members" ADD CONSTRAINT "fk_project_members__role_id__roles"
      FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION DEFERRABLE INITIALLY DEFERRED`);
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

    await q.query(`DROP TRIGGER IF EXISTS trg_user_role_assignments_check_role ON user_role_assignments`);
    await q.query(`DROP FUNCTION IF EXISTS user_role_assignments_check_role()`);
    await q.query(`DROP TABLE "user_role_assignments"`);
  }
}
