import {
  endpointKey,
  endpointMatchesRequest,
  normalizeServicePath,
  pathPatternMatches,
} from './api-endpoint.utils.js';

describe('api-endpoint.utils', () => {
  it('normalizes paths relative to api/v1', () => {
    expect(normalizeServicePath('/users')).toBe('/users');
    expect(normalizeServicePath('/api/v1/users')).toBe('/users');
  });

  it('matches parametrized routes', () => {
    expect(pathPatternMatches('/users/:id', '/users/550e8400-e29b-41d4-a716-446655440000')).toBe(
      true,
    );
    expect(pathPatternMatches('/users/:id', '/users')).toBe(false);
  });

  it('builds endpoint keys and matches grants to requests', () => {
    const grant = { method: 'GET' as const, path: '/users/:id' };
    const request = { method: 'GET' as const, path: '/users/abc' };
    expect(endpointKey(grant)).toBe('GET:/users/:id');
    expect(endpointMatchesRequest(grant, request)).toBe(true);
  });
});
