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
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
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
import { CreateProductDto } from './dto/create-product.dto.js';
import { ListProductsQueryDto } from './dto/list-products-query.dto.js';
import { PaginatedProductsResponseDto } from './dto/paginated-products-response.dto.js';
import { ProductResponseDto } from './dto/product-response.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { ProductsService } from './products.service.js';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Public()
  @Get()
  @ApiOkResponse({ type: PaginatedProductsResponseDto })
  list(@Query() query: ListProductsQueryDto): Promise<PaginatedProductsResponseDto> {
    return this.products.findAll(query);
  }

  @Public()
  @Get(':id')
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiNotFoundResponse()
  getById(@Param('id', ParseUUIDPipe) id: string): Promise<ProductResponseDto> {
    return this.products.findOne(id);
  }

  @Post()
  @RequireService(Endpoint.ProductsCreate)
  @ApiBearerAuth('access-token')
  @ApiCreatedResponse({ type: ProductResponseDto })
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  create(
    @CurrentUser() user: RequestUser,
    @Body() body: CreateProductDto,
  ): Promise<ProductResponseDto> {
    return this.products.create(body, user.id);
  }

  @Patch(':id')
  @RequireService(Endpoint.ProductsUpdate)
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  update(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateProductDto,
  ): Promise<ProductResponseDto> {
    return this.products.update(id, body, user.id);
  }

  @Post(':id/enable')
  @RequireService(Endpoint.ProductsEnable)
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  enable(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProductResponseDto> {
    return this.products.enable(id, user.id);
  }

  @Post(':id/disable')
  @RequireService(Endpoint.ProductsDisable)
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  disable(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProductResponseDto> {
    return this.products.disable(id, user.id);
  }

  @Delete(':id')
  @RequireService(Endpoint.ProductsDelete)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('access-token')
  @ApiNoContentResponse({ description: 'Baja lógica: deleted=true y active=false' })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  remove(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.products.softDelete(id, user.id);
  }
}
