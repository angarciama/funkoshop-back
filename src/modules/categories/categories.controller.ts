import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { RequireService } from '../../common/decorators/require-endpoint.decorator.js';
import { Endpoint } from '../../common/domain/api-endpoints.catalog.js';
import type { RequestUser } from '../auth/auth.types.js';
import { CategoriesService } from './categories.service.js';
import { CategoryResponseDto } from './dto/category-response.dto.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Public()
  @Get()
  @ApiOkResponse({ type: CategoryResponseDto, isArray: true })
  list(): Promise<CategoryResponseDto[]> {
    return this.categories.findAll();
  }

  @Public()
  @Get('by-slug/:slug')
  @ApiOkResponse({ type: CategoryResponseDto })
  @ApiNotFoundResponse()
  getBySlug(@Param('slug') slug: string): Promise<CategoryResponseDto> {
    return this.categories.findBySlug(slug);
  }

  @Public()
  @Get(':id')
  @ApiOkResponse({ type: CategoryResponseDto })
  @ApiNotFoundResponse()
  getById(@Param('id', ParseUUIDPipe) id: string): Promise<CategoryResponseDto> {
    return this.categories.findOne(id);
  }

  @Post()
  @RequireService(Endpoint.CategoriesCreate)
  @ApiBearerAuth('access-token')
  @ApiCreatedResponse({ type: CategoryResponseDto })
  @ApiConflictResponse({ description: 'slug duplicado' })
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  create(
    @CurrentUser() user: RequestUser,
    @Body() body: CreateCategoryDto,
  ): Promise<CategoryResponseDto> {
    return this.categories.create(body, user.id);
  }

  @Patch(':id')
  @RequireService(Endpoint.CategoriesUpdate)
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: CategoryResponseDto })
  @ApiNotFoundResponse()
  @ApiConflictResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  update(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    return this.categories.update(id, body, user.id);
  }

  @Post(':id/enable')
  @RequireService(Endpoint.CategoriesEnable)
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: CategoryResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  enable(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CategoryResponseDto> {
    return this.categories.enable(id, user.id);
  }

  @Post(':id/disable')
  @RequireService(Endpoint.CategoriesDisable)
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: CategoryResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  disable(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CategoryResponseDto> {
    return this.categories.disable(id, user.id);
  }

  @Delete(':id')
  @RequireService(Endpoint.CategoriesDelete)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('access-token')
  @ApiNotFoundResponse()
  @ApiNoContentResponse({ description: 'Baja lógica: deleted=true y active=false' })
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  remove(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.categories.softDelete(id, user.id);
  }
}
