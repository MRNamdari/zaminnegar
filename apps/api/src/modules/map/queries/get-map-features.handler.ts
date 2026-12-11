import { Logger } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import { Action, Resource } from '../../auth/permissions';
import { PermissionDeniedError } from '../../auth/errors/permission-denied.error';
import { MapFeaturesResponseDto } from '../dto/map-features-response.dto';
import { MapFeatureResponseDto } from '../dto/map-feature-response.dto';
import { MapRepository } from '../repositories/map.repository';
import { GetMapFeaturesQuery } from './get-map-features.query';

@QueryHandler(GetMapFeaturesQuery)
export class GetMapFeaturesHandler implements IQueryHandler<
  GetMapFeaturesQuery,
  MapFeaturesResponseDto
> {
  private readonly logger = new Logger(GetMapFeaturesHandler.name);

  constructor(
    private readonly map: MapRepository,
    private readonly auth: AccessPolicyService,
  ) {}

  async execute({
    dto,
    principal,
  }: GetMapFeaturesQuery): Promise<MapFeaturesResponseDto> {
    // Every level of the map is needed: the caller must be able to read all four resources in the project, and sees
    // of each only the records its grants reach.
    const scope = (resource: Resource) =>
      this.auth.queryScope(principal, Action.read, resource, [dto.projectId]);
    for (const resource of [Resource.boundary, Resource.region, Resource.block, Resource.parcel]) {
      if (scope(resource).grants.length === 0) throw new PermissionDeniedError();
    }

    const { regions, blocks, parcels } = await this.map.findFeatures(dto.projectId, {
      regions: scope(Resource.region),
      blocks: scope(Resource.block),
      parcels: scope(Resource.parcel),
    });
    const mapped = [
      ...regions.map(MapFeatureResponseDto.fromRegion),
      ...blocks.map(MapFeatureResponseDto.fromBlock),
      ...parcels.map(MapFeatureResponseDto.fromParcel),
    ];
    const features = mapped.filter(
      (feature): feature is MapFeatureResponseDto => feature !== null,
    );

    if (features.length !== mapped.length) {
      this.logger.warn(
        `${mapped.length - features.length} multipart feature(s) omitted from the map response`,
      );
    }

    return MapFeaturesResponseDto.from(features);
  }
}
