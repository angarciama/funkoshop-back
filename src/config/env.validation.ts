import { InternalServerErrorException } from '@nestjs/common';

const required = ['DATABASE_URL', 'JWT_SECRET'] as const;

export function validateEnv(): void {
  const missing = required.filter((key) => !process.env[key]?.trim());
  if (missing.length > 0) {
    throw new InternalServerErrorException(
      `Missing required environment variables: ${missing.join(', ')}`,
    );
  }

  const secret = process.env.JWT_SECRET ?? '';
  if (secret.length < 32) {
    throw new InternalServerErrorException('JWT_SECRET must be at least 32 characters for HS256');
  }
}
