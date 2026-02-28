import { Body, Controller, Get, Post, Req, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { Public } from './public.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('health')
  @Public()
  health() {
    return { status: 'ok' };
  }

  @Post('login')
  @Public()
  login(@Body() body: { email: string; password: string }) {
    if (!body?.email || !body?.password) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.authService.login(body?.email, body?.password);
  }

  @Post('refresh')
  @Public()
  refresh(@Req() req: Request, @Body() body?: { access_token?: string }) {
    const tokenFromBody = body?.access_token?.trim();
    const authHeader = req.headers.authorization ?? '';
    const tokenFromHeader = authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : '';
    const token = tokenFromBody || tokenFromHeader;
    if (!token) {
      throw new UnauthorizedException('Missing token');
    }
    return this.authService.refresh(token);
  }

  @Post('logout')
  logout() {
    return { status: 'ok' };
  }
}
