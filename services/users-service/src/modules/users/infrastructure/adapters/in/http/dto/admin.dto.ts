import { IsEnum, ValidateIf } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserStatusDto {
  @ApiProperty({
    description: 'Nuevo estado de la cuenta.',
    enum: ['ACTIVE', 'SUSPENDED'],
    example: 'SUSPENDED',
  })
  @IsEnum(['ACTIVE', 'SUSPENDED'])
  status!: 'ACTIVE' | 'SUSPENDED';
}

export class ChangeUserRoleDto {
  @ApiProperty({
    description: 'Rol que se asignará a la cuenta.',
    enum: ['CUSTOMER', 'ADMIN'],
    example: 'CUSTOMER',
  })
  @IsEnum(['CUSTOMER', 'ADMIN'])
  role!: 'CUSTOMER' | 'ADMIN';

  @ApiPropertyOptional({
    description:
      'Tipo de vinculación para usuarios ADMIN heredados sin una vinculación de cliente previa registrada. Las vinculaciones previas se restauran automáticamente.',
    enum: ['ESTUDIANTE', 'DOCENTE'],
    example: 'ESTUDIANTE',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsEnum(['ESTUDIANTE', 'DOCENTE'])
  vinculationType?: 'ESTUDIANTE' | 'DOCENTE';
}
