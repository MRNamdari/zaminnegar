import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { IsEnum } from 'class-validator';
import { Action, Resource, Target } from '../permissions';

/** A permission: one action on the records of one target (own, others, any) of one resource. Request item and response item. */
export class PermissionDto {
  @ApiProperty({ enum: Resource, enumName: 'Resource' })
  @Expose()
  @IsEnum(Resource)
  resource!: Resource;

  @ApiProperty({ enum: Action, enumName: 'Action' })
  @Expose()
  @IsEnum(Action)
  action!: Action;

  @ApiProperty({
    enum: Target,
    enumName: 'Target',
    description: 'Which records: those that relate to the caller (`own`), those that do not (`others`), or all (`any`)',
  })
  @Expose()
  @IsEnum(Target)
  target!: Target;
}
