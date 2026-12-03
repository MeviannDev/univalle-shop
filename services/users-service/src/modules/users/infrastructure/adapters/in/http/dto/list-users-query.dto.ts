import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import type { RoleValue } from '../../../../../domain/value-objects/role.js';
import type { UserStatusValue } from '../../../../../domain/value-objects/user-status.js';
import type { VinculationTypeValue } from '../../../../../domain/value-objects/vinculation-type.js';

export class ListUsersQueryDto {
  @ApiPropertyOptional({ enum: ['CUSTOMER', 'ADMIN'] })
  @IsOptional()
  @IsEnum(['CUSTOMER', 'ADMIN'])
  role?: RoleValue;

  @ApiPropertyOptional({
    enum: ['PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED'],
  })
  @IsOptional()
  @IsEnum(['PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED'])
  status?: UserStatusValue;

  @ApiPropertyOptional({
    enum: ['ESTUDIANTE', 'DOCENTE', 'ADMINISTRATIVO'],
  })
  @IsOptional()
  @IsEnum(['ESTUDIANTE', 'DOCENTE', 'ADMINISTRATIVO'])
  vinculationType?: VinculationTypeValue;
}
