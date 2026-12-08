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
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequireService } from '../../common/decorators/require-endpoint.decorator.js';
import { Endpoint } from '../../common/domain/api-endpoints.catalog.js';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import type { RequestUser } from '../auth/auth.types.js';
import { PaginatedUsersResponseDto } from './dto/paginated-users-response.dto.js';
import { UpdateUserMeDto } from './dto/update-user-me.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { UsersService } from './users.service.js';

@ApiBearerAuth('access-token')
@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @ApiOkResponse({ type: UserResponseDto })
  @ApiUnauthorizedResponse()
  getMe(@CurrentUser() user: RequestUser): Promise<UserResponseDto> {
    return this.users.findMe(user.id);
  }

  @Patch('me')
  @ApiOkResponse({ type: UserResponseDto })
  @ApiUnauthorizedResponse()
  updateMe(
    @CurrentUser() user: RequestUser,
    @Body() body: UpdateUserMeDto,
  ): Promise<UserResponseDto> {
    return this.users.updateMe(user.id, body);
  }

  @Get()
  @RequireService(Endpoint.UsersList)
  @ApiOkResponse({ type: PaginatedUsersResponseDto })
  @ApiForbiddenResponse()
  list(@Query() query: PaginationQueryDto): Promise<PaginatedUsersResponseDto> {
    return this.users.findAll(query.page, query.limit);
  }

  @Get(':id')
  @RequireService(Endpoint.UsersGet)
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse()
  @ApiForbiddenResponse()
  getById(@Param('id', ParseUUIDPipe) id: string): Promise<UserResponseDto> {
    return this.users.findOne(id);
  }

  @Post(':id/enable')
  @RequireService(Endpoint.UsersEnable)
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse()
  @ApiForbiddenResponse()
  enable(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UserResponseDto> {
    return this.users.enable(id, user.id);
  }

  @Post(':id/disable')
  @RequireService(Endpoint.UsersDisable)
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse()
  @ApiBadRequestResponse({ description: 'No puedes deshabilitar tu propia cuenta' })
  @ApiForbiddenResponse()
  disable(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UserResponseDto> {
    return this.users.disable(id, user.id);
  }

  @Delete(':id')
  @RequireService(Endpoint.UsersDelete)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Baja lógica de usuario' })
  @ApiNotFoundResponse()
  @ApiBadRequestResponse({ description: 'No puedes eliminar tu propia cuenta' })
  @ApiForbiddenResponse()
  remove(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.users.softDelete(id, user.id);
  }
}
