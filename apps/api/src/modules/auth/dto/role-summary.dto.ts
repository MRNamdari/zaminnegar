import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class RoleSummaryDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id!: string;

  @ApiProperty({
    example: 'manager',
    required: true,
    minLength: 3,
    maxLength: 100,
  })
  @Expose()
  name!: string;

  @ApiProperty({ type: String, nullable: true, description: 'Localized display label for predefined roles; null for custom roles' })
  @Expose()
  displayName!: string | null;

  @ApiProperty({ description: 'Predefined (seeded) role' })
  @Expose()
  isSystem!: boolean;
}
