import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { UserRole, UserStatus } from '../users/entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto, lang = 'en'): Promise<{ message: string }> {
    const user = await this.usersService.createPending(dto, lang);

    // Send confirmation to the registering user (fire-and-forget)
    this.mailService.sendRegistrationConfirmation({
      to: user.email,
      fullName: `${user.firstName} ${user.lastName}`,
      username: user.username,
      lang: user.preferredLanguage,
    });

    // Notify admin about the pending registration (fire-and-forget)
    const adminEmail = this.config.get<string>('ADMIN_EMAIL');
    if (adminEmail) {
      this.mailService.sendNewRegistrationAlert({
        adminEmail,
        userFullName: `${user.firstName} ${user.lastName}`,
        userEmail: user.email,
        username: user.username,
        lang,
      });
    }

    return { message: 'errors.registrationSubmitted' };
  }

  async preLogin(identifier: string, password: string): Promise<{ requiresPasskey: boolean }> {
    const user = await this.usersService.findByUsernameOrEmail(identifier);

    if (!user) {
      throw new UnauthorizedException('errors.invalidCredentials');
    }

    if (user.status === UserStatus.PENDING) {
      throw new BadRequestException('errors.pendingApproval');
    }

    if (user.status === UserStatus.REJECTED) {
      throw new UnauthorizedException('errors.registrationRejected');
    }

    const bcrypt = await import('bcrypt');
    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    if (!passwordOk) {
      throw new UnauthorizedException('errors.invalidCredentials');
    }

    return { requiresPasskey: user.role !== UserRole.ADMIN };
  }

  async login(dto: LoginDto): Promise<{ accessToken: string; user: UserResponseDto }> {
    const user = await this.usersService.findByUsernameOrEmail(dto.identifier);

    if (!user) {
      throw new UnauthorizedException('errors.invalidCredentials');
    }

    if (user.status === UserStatus.PENDING) {
      throw new BadRequestException('errors.pendingApproval');
    }

    if (user.status === UserStatus.REJECTED) {
      throw new UnauthorizedException('errors.registrationRejected');
    }

    const validUser = await this.usersService.validateCredentials(
      dto.identifier,
      dto.password,
      dto.passkey,
    );

    if (!validUser) {
      throw new UnauthorizedException('errors.invalidCredentials');
    }

    const payload = { sub: validUser.id, username: validUser.username, role: validUser.role };
    const accessToken = this.jwtService.sign(payload);

    return { accessToken, user: UserResponseDto.fromEntity(validUser) };
  }

  me(user: import('../users/entities/user.entity').User): UserResponseDto {
    return UserResponseDto.fromEntity(user);
  }

  async updateLanguage(userId: string, lang: string): Promise<{ success: boolean }> {
    const validLangs = ['en', 'es'];
    const safeLang = validLangs.includes(lang) ? lang : 'en';
    await this.usersService.updateLanguage(userId, safeLang);
    return { success: true };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserResponseDto> {
    const data: Record<string, string> = {};
    if (dto.firstName) data['firstName'] = dto.firstName;
    if (dto.lastName) data['lastName'] = dto.lastName;
    if (dto.preferredLanguage) {
      const validLangs = ['en', 'es'];
      data['preferredLanguage'] = validLangs.includes(dto.preferredLanguage) ? dto.preferredLanguage : 'en';
    }
    if (dto.preferredCurrency) {
      data['preferredCurrency'] = dto.preferredCurrency;
    }
    const user = await this.usersService.updateProfile(userId, data);
    return UserResponseDto.fromEntity(user);
  }
}
