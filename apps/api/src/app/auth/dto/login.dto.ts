import { IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  /** Accepts either a username or an email address */
  @IsString()
  @MinLength(1)
  identifier: string;

  @IsString()
  @MinLength(1)
  password: string;

  @IsOptional()
  @IsString()
  passkey?: string;
}
