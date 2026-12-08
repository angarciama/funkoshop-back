import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRED_ENDPOINT_KEY } from '../decorators/require-endpoint.decorator.js';
import { Endpoint } from '../domain/api-endpoints.catalog.js';
import { PermissionsGuard } from './permissions.guard.js';

describe('PermissionsGuard', () => {
  const reflector = {
    getAllAndOverride: vi.fn(),
  };
  const guard = new PermissionsGuard(reflector as unknown as Reflector);

  const buildContext = (url: string) =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'POST',
          originalUrl: url,
          user: {
            id: 'u1',
            email: 'a@b.c',
            role: 'admin',
            endpoints: [{ method: 'POST', path: '/categories' }],
          },
        }),
      }),
    }) as never;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows when no endpoint metadata', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(buildContext('/api/v1/categories'))).toBe(true);
  });

  it('allows when role has the assigned service path', () => {
    const ctx = buildContext('/api/v1/categories');
    reflector.getAllAndOverride.mockReturnValue(Endpoint.CategoriesCreate);
    expect(guard.canActivate(ctx)).toBe(true);
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(REQUIRED_ENDPOINT_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
  });

  it('denies when endpoint is not assigned to role', () => {
    reflector.getAllAndOverride.mockReturnValue(Endpoint.RolesCreate);
    expect(() => guard.canActivate(buildContext('/api/v1/categories'))).toThrow(ForbiddenException);
  });
});
