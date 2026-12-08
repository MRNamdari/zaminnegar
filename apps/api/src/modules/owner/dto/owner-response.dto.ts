import { ApiProperty } from '@nestjs/swagger';
import { Expose, plainToInstance } from 'class-transformer';
import { IOwner } from '@/common/interfaces/owner.interface';
import { OwnerStatus } from '@/common/enums/owner-status.enum';
import { OwnerType } from '@/common/enums/owner-type.enum';

export class OwnerResponseDto {
  @ApiProperty({ format: 'uuid' }) @Expose() id!: string;
  @ApiProperty({ format: 'uuid' }) @Expose() projectId!: string;
  @ApiProperty({ format: 'uuid', nullable: true, required: false })
  @Expose()
  userId?: string | null;
  @ApiProperty() @Expose() name!: string;
  @ApiProperty({ nullable: true, required: false, type: 'string' })
  @Expose()
  phone?: string | null;
  @ApiProperty({ nullable: true, required: false, type: 'string' })
  @Expose()
  email?: string | null;
  @ApiProperty({ nullable: true, required: false, type: 'string' })
  @Expose()
  notes?: string | null;
  @ApiProperty() @Expose() nationalId!: string;
  @ApiProperty({enum: OwnerStatus}) @Expose() status!: OwnerStatus;
  @ApiProperty({enum: OwnerType}) @Expose() type!: OwnerType;
  @ApiProperty({type:'number', required: false}) @Expose() parcelsCount?: number;
  @ApiProperty({type: 'number', required: false}) @Expose() totalArea?: number
  @ApiProperty() @Expose() createdAt!: Date;
  @ApiProperty() @Expose() updatedAt!: Date;


  static from(owner: IOwner): OwnerResponseDto {
    return plainToInstance(OwnerResponseDto, owner, {
      excludeExtraneousValues: true,
    });
  }
}
