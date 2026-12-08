import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { Public } from '../../common/decorators/public.decorator.js';
import { PrismaHealthIndicator } from './prisma-health.indicator.js';

class LivenessResponseDto {
  status!: 'ok';
}

@Public()
@ApiTags('health')
@Controller()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: PrismaHealthIndicator,
  ) {}

  @Get('health')
  @ApiOkResponse({
    description: 'Liveness: el proceso está arriba (sin comprobar dependencias)',
    schema: { type: 'object', properties: { status: { type: 'string', example: 'ok' } } },
  })
  live(): LivenessResponseDto {
    return { status: 'ok' };
  }

  @Get('ready')
  @HealthCheck()
  @ApiOkResponse({ description: 'Readiness: dependencias OK (p. ej. PostgreSQL)' })
  @ApiServiceUnavailableResponse({ description: 'Alguna dependencia no responde' })
  ready() {
    return this.health.check([() => this.database.isHealthy('database')]);
  }
}
