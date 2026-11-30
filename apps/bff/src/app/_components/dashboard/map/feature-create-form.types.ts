import type {
  CreateBlockDto,
  CreateParcelDto,
  CreateRegionDto,
} from '@zaminnegar/api-client';
import type { DraftConfigurationStepProps } from '@/app/features/map-editor';

export type FeatureCreateValues =
  | CreateRegionDto
  | CreateBlockDto
  | (CreateParcelDto & {
      ownerships?: Array<{ ownerId: string; sharePct: number }>;
    });

export type FeatureCreateFormProps =
  DraftConfigurationStepProps<FeatureCreateValues>;
