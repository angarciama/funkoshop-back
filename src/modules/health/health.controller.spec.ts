import { HealthCheckService } from '@nestjs/terminus';
import { Test, type TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller.js';
import { PrismaHealthIndicator } from './prisma-health.indicator.js';

describe('HealthController', () => {
  let controller: HealthController;

  const healthCheckService = { check: vi.fn().mockResolvedValue({ status: 'ok' }) };
  const database = {
    isHealthy: vi.fn().mockReturnValue(Promise.resolve({ database: { status: 'up' } })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: HealthCheckService, useValue: healthCheckService },
        { provide: PrismaHealthIndicator, useValue: database },
      ],
    }).compile();
    controller = module.get(HealthController);
  });

  it('live returns ok', () => {
    expect(controller.live()).toEqual({ status: 'ok' });
  });

  it('ready delegates to HealthCheckService', async () => {
    await controller.ready();
    expect(healthCheckService.check).toHaveBeenCalled();
  });
});
