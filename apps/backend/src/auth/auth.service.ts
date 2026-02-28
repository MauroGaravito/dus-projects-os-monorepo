import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class AuthService {
  private readonly saltRounds = 10;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (!user.is_active) {
      throw new ForbiddenException('User is inactive');
    }

    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const accessToken = this.signToken(user.user_id, user.email, user.role);
    return {
      access_token: accessToken,
      user: {
        id: user.user_id,
        email: user.email,
        role: user.role,
      },
    };
  }

  async refresh(token: string) {
    let payload: { sub: string; email: string; role: UserRole };
    try {
      payload = this.jwtService.verify<{ sub: string; email: string; role: UserRole }>(token);
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
    const user = await this.prisma.user.findUnique({
      where: { user_id: payload.sub },
      select: { user_id: true, email: true, role: true, is_active: true },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    if (!user.is_active) {
      throw new ForbiddenException('User is inactive');
    }

    return { access_token: this.signToken(user.user_id, user.email, user.role) };
  }

  async hashPassword(password: string) {
    return bcrypt.hash(password, this.saltRounds);
  }

  private signToken(userId: string, email: string, role: UserRole) {
    return this.jwtService.sign({ sub: userId, email, role });
  }
}
