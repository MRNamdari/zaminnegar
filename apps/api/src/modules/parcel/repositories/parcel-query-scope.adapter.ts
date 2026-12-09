import { Injectable } from '@nestjs/common';
import { Brackets, type SelectQueryBuilder } from 'typeorm';
import type {
  QueryAuthorizationScope,
  QueryScopeAdapter,
} from '../../auth/abilities/query-scope.types';
import { Action, Resource } from '../../auth/permissions';
import { Parcel } from '../entities/parcel.entity';

@Injectable()
export class ParcelQueryScopeAdapter implements QueryScopeAdapter<Parcel> {
  apply(
    query: SelectQueryBuilder<Parcel>,
    scope: QueryAuthorizationScope,
  ): SelectQueryBuilder<Parcel> {
    if (scope.resource !== Resource.parcel || scope.action !== Action.read)
      throw new Error('Parcel query scope only supports parcel:read');
    if (scope.rules.some(({ inverted }) => inverted))
      throw new Error('Parcel query scope does not support inverted rules');
    if (scope.projectIds?.length === 0) return query.andWhere('1 = 0');

    if (scope.projectIds) {
      query.andWhere('parcel.projectId IN (:...authorizedParcelProjectIds)', {
        authorizedParcelProjectIds: scope.projectIds,
      });
    }

    const rules = scope.rules.filter(({ conditions }) => conditions);
    if (scope.rules.some(({ conditions }) => !conditions)) return query;
    if (rules.length === 0) return query.andWhere('1 = 0');

    return query.andWhere(
      new Brackets((grants) => {
        rules.forEach((rule, index) => {
          const conditions = rule.conditions as Record<string, unknown>;
          const projectCondition = conditions.projectId;
          const ownerUserCondition = conditions.ownerUserIds;
          const unsupportedFields = Object.keys(conditions).filter(
            (field) => field !== 'projectId' && field !== 'ownerUserIds',
          );
          if (unsupportedFields.length > 0) {
            throw new Error(
              `Unsupported parcel query-scope conditions: ${unsupportedFields.join(', ')}`,
            );
          }

          const grant = new Brackets((condition) => {
            let hasCondition = false;
            if (typeof projectCondition === 'string') {
              const parameter = `parcelScopeProjectId${index}`;
              condition.where(`parcel.projectId = :${parameter}`, {
                [parameter]: projectCondition,
              });
              hasCondition = true;
            } else if (
              typeof projectCondition === 'object' &&
              projectCondition !== null &&
              '$in' in projectCondition &&
              Object.keys(projectCondition).length === 1 &&
              Array.isArray(projectCondition.$in)
            ) {
              const projectIds = projectCondition.$in.filter(
                (projectId): projectId is string =>
                  typeof projectId === 'string',
              );
              if (projectIds.length !== projectCondition.$in.length) {
                throw new Error('Invalid project IDs in parcel query scope');
              }
              if (projectIds.length === 0) {
                condition.where('1 = 0');
              } else {
                const parameter = `parcelScopeProjectIds${index}`;
                condition.where(
                  `parcel.projectId IN (:...${parameter})`,
                  { [parameter]: projectIds },
                );
              }
              hasCondition = true;
            } else if (projectCondition !== undefined) {
              throw new Error('Unsupported parcel project query-scope rule');
            }

            if (ownerUserCondition !== undefined) {
              if (
                typeof ownerUserCondition !== 'string' ||
                ownerUserCondition !== scope.principalId
              ) {
                if (hasCondition) condition.andWhere('1 = 0');
                else condition.where('1 = 0');
                return;
              }
              // Restrict both parcel rows and the ownerships serialized with them.
              const ownershipCondition =
                'owner.userId = :parcelScopeUserId';
              if (hasCondition) {
                condition.andWhere(
                  ownershipCondition,
                  { parcelScopeUserId: scope.principalId },
                );
              } else {
                condition.where(
                  ownershipCondition,
                  { parcelScopeUserId: scope.principalId },
                );
              }
              hasCondition = true;
            }

            if (!hasCondition) {
              condition.where('1 = 0');
            }
          });

          if (index === 0) grants.where(grant);
          else grants.orWhere(grant);
        });
      }),
    );
  }
}
