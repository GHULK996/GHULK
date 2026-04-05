import { IsEmail, IsString, MinLength, MaxLength, Matches } from 'class-validator';

export class AdminCreateUserDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-zA-Z0-9_]+$/, { message: 'Username can only contain letters, numbers and underscores' })
  username: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password: string;
}
