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
  Put,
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
import { RequireService } from '../../common/decorators/require-endpoint.decorator.js';
import { Endpoint } from '../../common/domain/api-endpoints.catalog.js';
import type { RequestUser } from '../auth/auth.types.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { RoleResponseDto } from './dto/role-response.dto.js';
import { SetRolePermissionsDto } from './dto/set-role-permissions.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { RolesService } from './roles.service.js';

@ApiTags('roles')
@ApiBearerAuth('access-token')
@Controller('roles')
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get()
  @RequireService(Endpoint.RolesList)
  @ApiOkResponse({ type: RoleResponseDto, isArray: true })
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  list(): Promise<RoleResponseDto[]> {
    return this.roles.findAll();
  }

  @Get(':id')
  @RequireService(Endpoint.RolesGet)
  @ApiOkResponse({ type: RoleResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  getById(@Param('id', ParseUUIDPipe) id: string): Promise<RoleResponseDto> {
    return this.roles.findOne(id);
  }

  @Post()
  @RequireService(Endpoint.RolesCreate)
  @ApiCreatedResponse({ type: RoleResponseDto })
  @ApiConflictResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  create(@CurrentUser() user: RequestUser, @Body() body: CreateRoleDto): Promise<RoleResponseDto> {
    return this.roles.create(body, user.id);
  }

  @Patch(':id')
  @RequireService(Endpoint.RolesUpdate)
  @ApiOkResponse({ type: RoleResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  update(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateRoleDto,
  ): Promise<RoleResponseDto> {
    return this.roles.update(id, body, user.id);
  }

  @Put(':id/permissions')
  @RequireService(Endpoint.RolesSetPermissions)
  @ApiOkResponse({ type: RoleResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  setPermissions(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: SetRolePermissionsDto,
  ): Promise<RoleResponseDto> {
    return this.roles.setPermissions(id, body.endpoints, user.id);
  }

  @Post(':id/enable')
  @RequireService(Endpoint.RolesEnable)
  @ApiOkResponse({ type: RoleResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  enable(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<RoleResponseDto> {
    return this.roles.enable(id, user.id);
  }

  @Post(':id/disable')
  @RequireService(Endpoint.RolesDisable)
  @ApiOkResponse({ type: RoleResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  disable(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<RoleResponseDto> {
    return this.roles.disable(id, user.id);
  }

  @Delete(':id')
  @RequireService(Endpoint.RolesDelete)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  remove(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.roles.softDelete(id, user.id);
  }
}
