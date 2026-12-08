export type JwtPayload = {
  sub: string;
  role: string;
};

import type { ServiceEndpointRef } from '../../common/domain/api-endpoint.utils.js';

export type RequestUser = {
  id: string;
  email: string;
  role: string;
  /** Servicios asignados al rol (`method` + path bajo `/api/v1`). */
  endpoints: ServiceEndpointRef[];
};
