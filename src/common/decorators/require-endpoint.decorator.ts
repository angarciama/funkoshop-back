import { SetMetadata } from '@nestjs/common';
import type { HttpMethod, ServiceEndpointRef } from '../domain/api-endpoint.utils.js';
import { normalizeServicePath } from '../domain/api-endpoint.utils.js';

export const REQUIRED_ENDPOINT_KEY = 'required_endpoint';

/** Exige que el rol tenga asignado este servicio (`method` + `path` bajo `/api/v1`). */
export const RequireEndpoint = (method: ServiceEndpointRef['method'], path: string) =>
  SetMetadata(REQUIRED_ENDPOINT_KEY, {
    method: method.toUpperCase() as HttpMethod,
    path: normalizeServicePath(path),
  } satisfies ServiceEndpointRef);

/** Variante con objeto del catálogo `Endpoint.*`. */
export const RequireService = (endpoint: ServiceEndpointRef) =>
  SetMetadata(REQUIRED_ENDPOINT_KEY, {
    method: endpoint.method.toUpperCase() as HttpMethod,
    path: normalizeServicePath(endpoint.path),
  } satisfies ServiceEndpointRef);
