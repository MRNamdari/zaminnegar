import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  AccessPolicyService,
  projectAttributes,
} from '../abilities/access-policy.service';
import { RecordAccessService } from '../access/record-access.service';
import { ResourceAccessRegistry } from '../access/resource-access';
import type { AuthenticatedRequest } from '../auth.types';
import {
  AUTHENTICATED_ONLY_KEY,
  IS_PUBLIC_KEY,
  PERMISSION_KEY,
  type PermissionRequirement,
} from '../decorators/access.decorators';
import { InvalidProjectIdError } from '../errors/invalid-project-id.error';
import { NoActiveProjectError } from '../errors/no-active-project.error';
import { NotAuthenticatedError } from '../errors/not-authenticated.error';
import { PermissionDeniedError } from '../errors/permission-denied.error';
import { ResourceNotFoundError } from '../errors/resource-not-found.error';
import { UUID_PATTERN } from '../utils/uuid';

/**
 * Global guard, second of two: the check at the HTTP edge. It resolves the project (and, for a single record, the
 * record's relation to the caller) from the database, asks the policy service, and fails closed: a route with no
 * declared access rule is denied. A record the caller may not reach is answered like one that does not exist.
 * Handlers re-check the rules that depend on request data, so the guard is never the only line of defence.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly policy: AccessPolicyService,
    private readonly records: RecordAccessService,
    private readonly registry: ResourceAccessRegistry,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return true;
    const targets = [context.getHandler(), context.getClass()];
    if (
      this.reflector.getAllAndOverride<boolean | undefined>(
        IS_PUBLIC_KEY,
        targets,
      )
    )
      return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const { principal } = request;
    if (!principal) throw new NotAuthenticatedError();
    if (
      this.reflector.getAllAndOverride<boolean | undefined>(
        AUTHENTICATED_ONLY_KEY,
        targets,
      )
    )
      return true;

    const requirement = this.reflector.get<PermissionRequirement | undefined>(
      PERMISSION_KEY,
      context.getHandler(),
    );
    if (!requirement) throw new PermissionDeniedError(); // fail closed: unannotated route

    const { resource, action, scope } = requirement;

    if (scope === 'system') {
      this.policy.assertSystem(principal, action, resource);
      return true;
    }

    if (scope === 'active') {
      const { activeProjectId } = principal;
      if (!activeProjectId) throw new NoActiveProjectError();
      // Still authorized like any other project: the active project is a choice, not a grant.
      this.assertMayCreate(principal, action, resource, activeProjectId);
      return true;
    }

    if (scope === 'query') {
      const raw: unknown = request.query.projectId;
      if (raw === undefined) {
        request.queryScope = this.policy.queryScope(principal, action, resource);
        return true;
      }
      // The caller named a project: it must be one of theirs and hold the permission there; the list is narrowed to it.
      const projectId = this.requireUuid(raw);
      if (
        !this.policy.isRelatedTo(principal, projectId) ||
        !this.policy.hasGrantIn(principal, action, resource, projectId)
      )
        this.policy.assertCan(
          principal,
          action,
          resource,
          projectAttributes(resource, projectId),
        );
      request.queryScope = this.policy.queryScope(principal, action, resource, [projectId]);
      return true;
    }

    if (scope === 'body') {
      const projectId = this.requireUuid(
        (request.body as { projectId?: unknown } | undefined)?.projectId,
      );
      this.assertMayCreate(principal, action, resource, projectId);
      return true;
    }

    // scope === 'param'
    const id = request.params[requirement.param];
    const record =
      typeof id === 'string'
        ? await this.records.load(requirement.idOf, id, principal.user.id)
        : null;
    if (!record) throw new ResourceNotFoundError();
    // A record in a project the caller has nothing to do with answers exactly like a record that does not exist.
    if (!this.policy.isRelatedTo(principal, record.projectId))
      throw new ResourceNotFoundError();

    if (requirement.idOf !== resource) {
      // Children of the record: the permission must be held in its project; which children is the scope's business.
      if (!this.policy.hasGrantIn(principal, action, resource, record.projectId))
        throw new PermissionDeniedError();
      request.queryScope = this.policy.queryScope(principal, action, resource, [record.projectId]);
      return true;
    }

    if (this.policy.can(principal, action, resource, record.attributes)) return true;
    // Holding the permission for other records only: this one is not the caller's to see.
    throw this.policy.hasGrantIn(principal, action, resource, record.projectId)
      ? new ResourceNotFoundError()
      : new PermissionDeniedError();
  }

  /** A record to be created in `projectId`: it does not exist yet, so it relates to nobody ... unless the request decides. */
  private assertMayCreate(
    principal: NonNullable<AuthenticatedRequest['principal']>,
    action: PermissionRequirement['action'],
    resource: PermissionRequirement['resource'],
    projectId: string,
  ): void {
    if (
      this.registry.get(resource)?.relationFromRequest &&
      this.policy.hasGrantIn(principal, action, resource, projectId)
    )
      return; // the handler checks the relation of the record it creates
    this.policy.assertCan(
      principal,
      action,
      resource,
      this.policy.newRecordAttributes(resource, projectId),
    );
  }

  private requireUuid(value: unknown): string {
    if (typeof value !== 'string' || !UUID_PATTERN.test(value))
      throw new InvalidProjectIdError();
    return value;
  }
}
