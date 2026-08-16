import {
  IsNotEmpty,
  IsString,
  Length,
  IsOptional,
  IsIn,
  IsNumberString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// 登录 DTO
export class LoginDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '用户账号', example: 'admin' })
  userCode: string;

  @IsNotEmpty()
  @IsString()
  @Length(5, 32)
  @ApiProperty({
    description: '密码（RSA加密后）',
    example: 'encrypted_password',
  })
  pwd: string;
}

// 登录返回 DTO
export class LoginBackDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '刷新令牌' })
  refershToken?: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '访问令牌' })
  token: string;
}

// 创建用户 DTO
export class CreateUserDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '用户账号', example: 'zhangsan' })
  userCode: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '姓名', example: '张三' })
  name?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '昵称', example: '张三昵称' })
  nickname?: string;

  @IsNotEmpty()
  @IsString()
  @Length(11, 11)
  @ApiProperty({ description: '手机号', example: '13800138000' })
  mobile: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    description: '密码（RSA加密后）',
    example: 'encrypted_password',
  })
  pwd: string;

  @IsOptional()
  @IsString()
  @IsIn(['Y', 'N'])
  @ApiPropertyOptional({
    description: '状态：Y-启用，N-禁用',
    example: 'Y',
    enum: ['Y', 'N'],
  })
  enabled?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '系统标识', example: 'system' })
  system?: string;
}

// 更新用户 DTO
export class UpdateUserDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '用户ID', example: 'nanoid_16_chars' })
  id: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '用户账号', example: 'zhangsan' })
  userCode?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '姓名', example: '张三' })
  name?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '昵称', example: '张三昵称' })
  nickname?: string;

  @IsOptional()
  @IsString()
  @Length(11, 11)
  @ApiPropertyOptional({ description: '手机号', example: '13800138000' })
  mobile?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: '密码（RSA加密后），不传则不修改',
    example: 'encrypted_password',
  })
  pwd?: string;

  @IsOptional()
  @IsString()
  @IsIn(['Y', 'N'])
  @ApiPropertyOptional({
    description: '状态：Y-启用，N-禁用',
    example: 'Y',
    enum: ['Y', 'N'],
  })
  enabled?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '系统标识', example: 'system' })
  system?: string;
}

// 查询用户列表 DTO
export class QueryUserDto {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: '用户账号（模糊搜索）',
    example: 'zhang',
  })
  userCode?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '姓名（模糊搜索）', example: '张' })
  name?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '手机号（模糊搜索）', example: '138' })
  mobile?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: '系统标识', example: 'system' })
  system?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: '通用关键字（OR 匹配 userCode/name/mobile 任一字段）',
    example: '张',
  })
  keyword?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: '需要排除的用户 id（传值则结果排除该用户，不传则不排除）',
    example: 'nanoid_16_chars',
  })
  excludeUserId?: string;

  @IsOptional()
  @IsNumberString()
  @ApiPropertyOptional({ description: '页码', example: '1' })
  page?: number;

  @IsOptional()
  @IsNumberString()
  @ApiPropertyOptional({ description: '每页数量', example: '10' })
  pageSize?: number;
}

// 用户ID DTO
export class UserIdDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '用户ID', example: 'nanoid_16_chars' })
  id: string;
}

// Token 登录 DTO
export class TokenLoginDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '刷新令牌' })
  refershToken: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '访问令牌' })
  token: string;
}

// Token 登录返回 DTO
export class TokenLoginBackDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '新的访问令牌' })
  token: string;
}

// 扫码登录 DTO
export class QrLoginDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '扫码会话 ticket', example: 'uuid' })
  ticket: string;
}
