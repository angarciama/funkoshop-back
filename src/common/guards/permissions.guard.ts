import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { RequestUser } from '../../modules/auth/auth.types.js';
import { REQUIRED_ENDPOINT_KEY } from '../decorators/require-endpoint.decorator.js';
import {
  endpointKey,
  endpointMatchesRequest,
  type ServiceEndpointRef,
  servicePathFromHttpRequest,
} from '../domain/api-endpoint.utils.js';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<ServiceEndpointRef | undefined>(
      REQUIRED_ENDPOINT_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required) {
      return true;
    }

    const http = context.switchToHttp().getRequest<Request & { user?: RequestUser }>();
    const actual: ServiceEndpointRef = {
      method: http.method.toUpperCase() as ServiceEndpointRef['method'],
      path: servicePathFromHttpRequest(http.originalUrl ?? http.url),
    };

    if (!endpointMatchesRequest(required, actual)) {
      throw new ForbiddenException();
    }

    if (!http.user) {
      throw new ForbiddenException();
    }

    const requiredKey = endpointKey(required);
    const allowed = http.user.endpoints.some(
      (grant) => endpointKey(grant) === requiredKey && endpointMatchesRequest(grant, actual),
    );
    if (!allowed) {
      throw new ForbiddenException();
    }

    return true;
  }
}
