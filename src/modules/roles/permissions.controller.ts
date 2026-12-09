import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RequireService } from '../../common/decorators/require-endpoint.decorator.js';
import { Endpoint } from '../../common/domain/api-endpoints.catalog.js';
import { PermissionResponseDto } from './dto/permission-response.dto.js';
import { RolesService } from './roles.service.js';

@ApiTags('permissions')
@ApiBearerAuth('access-token')
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly roles: RolesService) {}

  @Get()
  @RequireService(Endpoint.PermissionsList)
  @ApiOkResponse({ type: PermissionResponseDto, isArray: true })
  @ApiUnauthorizedResponse()
  @ApiForbiddenResponse()
  list(): Promise<PermissionResponseDto[]> {
    return this.roles.findAllPermissions();
  }
}
