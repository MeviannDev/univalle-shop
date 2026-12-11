import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
  UseFilters,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CreateCategoryUseCase } from '../../application/use-cases/create-category.use-case.js';
import { DeleteCategoryUseCase } from '../../application/use-cases/delete-category.use-case.js';
import { ListCategoriesUseCase } from '../../application/use-cases/list-categories.use-case.js';
import { AdminJwtGuard } from './admin-jwt.guard.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { ProductExceptionFilter } from './filters/product-exception.filter.js';

@Controller('categories')
@UseFilters(ProductExceptionFilter)
@ApiTags('Etiquetas')
export class CategoriesController {
  constructor(
    private readonly listCategories: ListCategoriesUseCase,
    private readonly createCategory: CreateCategoryUseCase,
    private readonly deleteCategory: DeleteCategoryUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar etiquetas' })
  @ApiOkResponse({ description: 'Lista de etiquetas.', type: [String] })
  findAll() {
    return this.listCategories.execute();
  }

  @Post()
  @UseGuards(AdminJwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear etiqueta' })
  @ApiCreatedResponse({ description: 'Etiqueta creada.' })
  @ApiUnauthorizedResponse({ description: 'Falta autenticación de administrador.' })
  @ApiConflictResponse({ description: 'La etiqueta ya existe.' })
  create(@Body() data: CreateCategoryDto) {
    return this.createCategory.execute(data.name);
  }

  @Delete(':name')
  @UseGuards(AdminJwtGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar etiqueta sin productos asociados' })
  @ApiNoContentResponse({ description: 'Etiqueta eliminada.' })
  @ApiUnauthorizedResponse({ description: 'Falta autenticación de administrador.' })
  @ApiConflictResponse({
    description: 'La etiqueta está asociada a productos.',
  })
  @ApiNotFoundResponse({ description: 'No existe la etiqueta.' })
  delete(@Param('name') name: string) {
    return this.deleteCategory.execute(name);
  }
}
