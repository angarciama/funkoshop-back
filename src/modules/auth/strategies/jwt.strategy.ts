import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { JwtPayload, RequestUser } from '../auth.types.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('jwt.secret'),
    });
  }

  async validate(payload: JwtPayload): Promise<RequestUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        role: {
          include: {
            permissions: { select: { method: true, path: true } },
          },
        },
      },
    });
    if (!user) {
      throw new UnauthorizedException();
    }
    if (!user.active || user.deleted) {
      throw new UnauthorizedException();
    }
    if (!user.role.active || user.role.deleted) {
      throw new UnauthorizedException();
    }
    return {
      id: user.id,
      email: user.email,
      role: user.role.code,
      endpoints: user.role.permissions.map((p) => ({
        method: p.method as RequestUser['endpoints'][number]['method'],
        path: p.path,
      })),
    };
  }
}
