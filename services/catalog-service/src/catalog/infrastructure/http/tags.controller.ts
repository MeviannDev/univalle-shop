import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CreateTagUseCase } from '../../application/use-cases/create-tag.use-case.js';
import { DeleteTagUseCase } from '../../application/use-cases/delete-tag.use-case.js';
import { ListTagsUseCase } from '../../application/use-cases/list-tags.use-case.js';
import { ResetTagsUseCase } from '../../application/use-cases/reset-tags.use-case.js';
import { AdminJwtGuard } from './admin-jwt.guard.js';
import { CreateTagDto, TagResponseDto } from './dto/tag.dto.js';
import { ProductExceptionFilter } from './filters/product-exception.filter.js';
import { ParseProductIdPipe } from './pipes/parse-product-id.pipe.js';

@Controller('tags')
@UseFilters(ProductExceptionFilter)
@ApiTags('Etiquetas')
export class TagsController {
  constructor(
    private readonly createTag: CreateTagUseCase,
    private readonly listTags: ListTagsUseCase,
    private readonly deleteTag: DeleteTagUseCase,
    private readonly resetTags: ResetTagsUseCase,
  ) {}

  @Post()
  @UseGuards(AdminJwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear etiqueta' })
  @ApiCreatedResponse({ type: TagResponseDto })
  @ApiConflictResponse({ description: 'La etiqueta ya existe.' })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({ description: 'Se requiere una cuenta administradora.' })
  create(@Body() data: CreateTagDto) {
    return this.createTag.execute(data.name);
  }

  @Get()
  @ApiOperation({ summary: 'Listar etiquetas' })
  @ApiOkResponse({ type: TagResponseDto, isArray: true })
  findAll() {
    return this.listTags.execute();
  }

  @Delete(':id')
  @UseGuards(AdminJwtGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar etiqueta y quitarla de los productos' })
  @ApiParam({ name: 'id', example: '665a1c42e249b316a38f0201' })
  @ApiNoContentResponse({ description: 'Etiqueta eliminada.' })
  @ApiNotFoundResponse({ description: 'No existe la etiqueta.' })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({ description: 'Se requiere una cuenta administradora.' })
  delete(@Param('id', ParseProductIdPipe) id: string) {
    return this.deleteTag.execute(id);
  }

  @Post('reset')
  @UseGuards(AdminJwtGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Restaurar etiquetas al estado inicial vacío' })
  @ApiNoContentResponse({ description: 'Las etiquetas fueron restauradas.' })
  @ApiUnauthorizedResponse({ description: 'Falta un JWT válido.' })
  @ApiForbiddenResponse({ description: 'Se requiere una cuenta administradora.' })
  reset() {
    return this.resetTags.execute();
  }
}
