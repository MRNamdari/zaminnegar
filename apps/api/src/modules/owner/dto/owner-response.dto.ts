import { ApiProperty } from '@nestjs/swagger';
import { Expose, plainToInstance } from 'class-transformer';
import { IOwner } from '@/common/interfaces/owner.interface';
import { OwnerStatus } from '@/common/enums/owner-status.enum';
import { OwnerType } from '@/common/enums/owner-type.enum';

export class OwnerResponseDto {
  @ApiProperty({ format: 'uuid' }) @Expose() id!: string;
  @ApiProperty({ format: 'uuid' }) @Expose() projectId!: string;
  @ApiProperty({ format: 'uuid' })
  @Expose()
  userId!: string;
  @ApiProperty() @Expose() name!: string;
  @ApiProperty({ nullable: true, required: false, type: 'string' })
  @Expose()
  phone?: string | null;
  @ApiProperty({ nullable: true, required: false, type: 'string' })
  @Expose()
  email?: string | null;
  @ApiProperty({ nullable: true, required: false, type: 'string' })
  @Expose()
  secondPhoneNumber?: string | null;
  @ApiProperty({ nullable: true, required: false, type: 'string' })
  @Expose()
  notes?: string | null;
  @ApiProperty() @Expose() nationalId!: string;
  @ApiProperty({ nullable: true, required: false, type: 'string', format: 'date', example: '1990-03-21' })
  @Expose()
  dateOfBirth?: string | null;
  @ApiProperty({ nullable: true, required: false, type: 'string' })
  @Expose()
  fatherName?: string | null;
  @ApiProperty({enum: OwnerStatus}) @Expose() status!: OwnerStatus;
  @ApiProperty({enum: OwnerType}) @Expose() type!: OwnerType;
  @ApiProperty({type:'number'}) @Expose() parcelsCount!: number;
  @ApiProperty({type: 'number'}) @Expose() totalArea!: number;
  @ApiProperty() @Expose() createdAt!: Date;
  @ApiProperty() @Expose() updatedAt!: Date;


  static from(owner: IOwner): OwnerResponseDto {
    return plainToInstance(OwnerResponseDto, owner, {
      excludeExtraneousValues: true,
    });
  }
}
