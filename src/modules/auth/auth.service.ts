import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';
import { auditOnCreate } from '../../common/domain/audit.constants.js';
import { catalogRowWhere } from '../../common/domain/catalog.constants.js';
import { newDbUuid } from '../../common/domain/db-uuid.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { JwtPayload } from './auth.types.js';
import type { AuthResponseDto, AuthUserResponseDto } from './dto/auth-response.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import { PasswordService } from './password.service.js';

const CUSTOMER_ROLE_CODE = 'customer';

type UserWithRole = User & {
  role: { code: string; active: boolean; deleted: boolean };
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    if (dto.password !== dto.passwordConfirm) {
      throw new BadRequestException('password and passwordConfirm must match');
    }

    const role = await this.prisma.role.findFirst({
      where: { code: CUSTOMER_ROLE_CODE, ...catalogRowWhere },
    });
    if (!role) {
      throw new BadRequestException('customer role is not configured in the database');
    }

    const email = dto.email.trim().toLowerCase();
    const username = dto.username.trim();

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { email: true, username: true },
    });
    if (existing) {
      if (existing.email === email) {
        throw new ConflictException('email already registered');
      }
      throw new ConflictException('username already taken');
    }

    const passwordHash = await this.passwords.hash(dto.password);
    const id = await newDbUuid(this.prisma);
    const user = await this.prisma.user.create({
      data: {
        id,
        email,
        username,
        fullName: dto.fullName.trim(),
        passwordHash,
        role: { connect: { id: role.id } },
        ...auditOnCreate(id),
      },
      include: { role: true },
    });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    const hashToCheck = user?.passwordHash ?? this.passwords.dummyHash();
    const valid = await this.passwords.verify(dto.password, hashToCheck);
    if (!user || !valid) {
      throw new UnauthorizedException('invalid email or password');
    }
    if (!this.isAccountUsable(user) || !this.isRoleUsable(user.role)) {
      throw new UnauthorizedException('invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  private buildAuthResponse(user: UserWithRole): AuthResponseDto {
    const payload: JwtPayload = { sub: user.id, role: user.role.code };
    const accessToken = this.jwt.sign(payload);
    return {
      accessToken,
      user: this.toAuthUser(user),
    };
  }

  private isAccountUsable(user: User): boolean {
    return user.active && !user.deleted;
  }

  private isRoleUsable(role: { active: boolean; deleted: boolean }): boolean {
    return role.active && !role.deleted;
  }

  private toAuthUser(user: UserWithRole): AuthUserResponseDto {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      fullName: user.fullName,
      role: user.role.code,
      avatarUrl: user.avatarUrl,
    };
  }
}
