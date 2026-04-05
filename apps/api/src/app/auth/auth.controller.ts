import { Body, Controller, Get, Headers, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(
    @Body() dto: RegisterDto,
    @Headers('accept-language') lang: string,
  ) {
    return this.authService.register(dto, lang?.split(',')[0]?.split('-')[0]?.trim() || 'en');
  }

  @Post('pre-login')
  preLogin(@Body() body: { identifier: string; password: string }) {
    return this.authService.preLogin(body.identifier, body.password);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: User) {
    return this.authService.me(user);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('language')
  updateLanguage(
    @CurrentUser() user: User,
    @Body('lang') lang: string,
  ) {
    return this.authService.updateLanguage(user.id, lang);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  updateProfile(
    @CurrentUser() user: User,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(user.id, dto);
  }
}
