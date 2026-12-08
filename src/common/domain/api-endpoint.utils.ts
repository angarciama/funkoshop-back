export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type ServiceEndpointRef = {
  method: HttpMethod;
  path: string;
};

export const API_V1_PREFIX = '/api/v1';

/** Ruta del servicio relativa a `baseUrl` (`/api/v1`), p. ej. `GET` + `/users`. */
export function normalizeServicePath(path: string): string {
  let p = path.trim();
  if (p.startsWith(API_V1_PREFIX)) {
    p = p.slice(API_V1_PREFIX.length);
  }
  if (!p.startsWith('/')) {
    p = `/${p}`;
  }
  return p === '' ? '/' : p;
}

export function endpointKey({ method, path }: ServiceEndpointRef): string {
  return `${method.toUpperCase()}:${normalizeServicePath(path)}`;
}

export function pathPatternMatches(pattern: string, actual: string): boolean {
  const patternSegs = normalizeServicePath(pattern).split('/').filter(Boolean);
  const actualSegs = normalizeServicePath(actual).split('/').filter(Boolean);
  if (patternSegs.length !== actualSegs.length) {
    return false;
  }
  return patternSegs.every((seg, i) => seg.startsWith(':') || seg === actualSegs[i]);
}

export function endpointMatchesRequest(
  grant: ServiceEndpointRef,
  request: ServiceEndpointRef,
): boolean {
  return (
    grant.method.toUpperCase() === request.method.toUpperCase() &&
    pathPatternMatches(grant.path, request.path)
  );
}

export function servicePathFromHttpRequest(originalUrl: string): string {
  const pathname = originalUrl.split('?')[0] ?? originalUrl;
  return normalizeServicePath(pathname);
}
