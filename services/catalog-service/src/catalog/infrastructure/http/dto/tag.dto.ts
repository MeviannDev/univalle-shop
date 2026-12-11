import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateTagDto {
  @ApiProperty({ example: 'Universitario', minLength: 1 })
  @IsString()
  @MinLength(1)
  name!: string;
}

export class TagResponseDto {
  @ApiProperty({ example: '665a1c42e249b316a38f0201' })
  id!: string;

  @ApiProperty({ example: 'universitario' })
  name!: string;

  @ApiProperty({ example: 'universitario' })
  slug!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}
