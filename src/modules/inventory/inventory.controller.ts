import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequireService } from '../../common/decorators/require-endpoint.decorator.js';
import { Endpoint } from '../../common/domain/api-endpoints.catalog.js';
import type { RequestUser } from '../auth/auth.types.js';
import { CreateInventoryAdjustmentDto } from './dto/create-inventory-adjustment.dto.js';
import { CreateInventoryReceiptDto } from './dto/create-inventory-receipt.dto.js';
import { ListInventoryMovementsQueryDto } from './dto/list-inventory-movements-query.dto.js';
import { LowStockResponseDto } from './dto/low-stock-response.dto.js';
import { PaginatedInventoryMovementsResponseDto } from './dto/paginated-inventory-movements-response.dto.js';
import { ProductInventoryResponseDto } from './dto/product-inventory-response.dto.js';
import { InventoryService } from './inventory.service.js';

@ApiTags('inventory')
@ApiBearerAuth('access-token')
@ApiUnauthorizedResponse({ description: 'JWT requerido' })
@ApiForbiddenResponse({ description: 'Servicio no asignado al rol' })
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('movements')
  @RequireService(Endpoint.InventoryMovementsList)
  @ApiOkResponse({ type: PaginatedInventoryMovementsResponseDto })
  listMovements(
    @Query() query: ListInventoryMovementsQueryDto,
  ): Promise<PaginatedInventoryMovementsResponseDto> {
    return this.inventory.listMovements(query);
  }

  @Get('low-stock')
  @RequireService(Endpoint.InventoryLowStock)
  @ApiOkResponse({ type: LowStockResponseDto })
  listLowStock(): Promise<LowStockResponseDto> {
    return this.inventory.listLowStock();
  }

  @Get('products/:productId')
  @RequireService(Endpoint.InventoryProductGet)
  @ApiOkResponse({ type: ProductInventoryResponseDto })
  @ApiNotFoundResponse()
  getByProduct(
    @Param('productId', ParseUUIDPipe) productId: string,
  ): Promise<ProductInventoryResponseDto> {
    return this.inventory.findByProductId(productId);
  }

  @Post('products/:productId/adjustments')
  @HttpCode(HttpStatus.OK)
  @RequireService(Endpoint.InventoryProductAdjust)
  @ApiOkResponse({ type: ProductInventoryResponseDto })
  @ApiNotFoundResponse()
  adjust(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: CreateInventoryAdjustmentDto,
    @CurrentUser() user: RequestUser,
  ): Promise<ProductInventoryResponseDto> {
    return this.inventory.adjust(productId, dto, user.id);
  }

  @Post('products/:productId/receipts')
  @RequireService(Endpoint.InventoryProductReceipt)
  @ApiCreatedResponse({ type: ProductInventoryResponseDto })
  @ApiNotFoundResponse()
  receipt(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: CreateInventoryReceiptDto,
    @CurrentUser() user: RequestUser,
  ): Promise<ProductInventoryResponseDto> {
    return this.inventory.receipt(productId, dto, user.id);
  }
}
