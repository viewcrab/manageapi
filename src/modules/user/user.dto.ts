import { IsNotEmpty, IsString, Length } from 'class-validator';
export class LoginDto {
  @IsNotEmpty()
  @IsString()
  userCode: string; // user_id 或 mobile

  @IsNotEmpty()
  @IsString()
  @Length(5, 32)
  pwd: string;
}

export class LoginBackDto {
  @IsNotEmpty()
  @IsString()
  refershToken?: string; // user_id 或 mobile

  @IsNotEmpty()
  @IsString()
  token: string;
}


export class TokenLoginDto {
  @IsNotEmpty()
  @IsString()
  refershToken: string; // user_id 或 mobile

  @IsNotEmpty()
  @IsString()
  token: string;
}

export class TokenLoginBackDto {
  @IsNotEmpty()
  @IsString()
  token: string;
}