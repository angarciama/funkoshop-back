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
import { CartService } from './cart.service.js';
import { AddCartItemDto } from './dto/add-cart-item.dto.js';
import { CartResponseDto } from './dto/cart-response.dto.js';
import { UpdateCartItemDto } from './dto/update-cart-item.dto.js';

@ApiTags('cart')
@ApiBearerAuth('access-token')
@ApiUnauthorizedResponse({ description: 'JWT requerido' })
@ApiForbiddenResponse({ description: 'Servicio no asignado al rol' })
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get('me')
  @RequireService(Endpoint.CartGetMe)
  @ApiOkResponse({ type: CartResponseDto })
  getMe(@CurrentUser() user: RequestUser): Promise<CartResponseDto> {
    return this.cart.getMyCart(user.id);
  }

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  @RequireService(Endpoint.CartClear)
  @ApiOkResponse({ type: CartResponseDto })
  clear(@CurrentUser() user: RequestUser): Promise<CartResponseDto> {
    return this.cart.clearCart(user.id);
  }

  @Post('me/items')
  @RequireService(Endpoint.CartAddItem)
  @ApiOkResponse({ type: CartResponseDto })
  addItem(@CurrentUser() user: RequestUser, @Body() dto: AddCartItemDto): Promise<CartResponseDto> {
    return this.cart.addItem(user.id, dto);
  }

  @Patch('me/items/:productId')
  @RequireService(Endpoint.CartUpdateItem)
  @ApiOkResponse({ type: CartResponseDto })
  @ApiNotFoundResponse()
  updateItem(
    @CurrentUser() user: RequestUser,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    return this.cart.updateItem(user.id, productId, dto);
  }

  @Delete('me/items/:productId')
  @HttpCode(HttpStatus.OK)
  @RequireService(Endpoint.CartRemoveItem)
  @ApiOkResponse({ type: CartResponseDto })
  @ApiNotFoundResponse()
  removeItem(
    @CurrentUser() user: RequestUser,
    @Param('productId', ParseUUIDPipe) productId: string,
  ): Promise<CartResponseDto> {
    return this.cart.removeItem(user.id, productId);
  }
}
