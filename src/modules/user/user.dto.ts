import {
  IsNotEmpty,
  IsString,
  Length,
  IsOptional,
  IsIn,
  IsNumberString,
  Min,
  Max,
  IsInt,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
// 登录 DTO
export class LoginDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ description: '用户账号', example: 'admin' })
  userCode: string;

  @IsNotEmpty()
  @IsString()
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

// 更新个人资料 DTO（App 端「我的」页自助修改，只放行昵称与头像）
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(1, 100)
  @ApiPropertyOptional({ description: '昵称', example: '大螃蟹之家' })
  nickname?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description:
      '头像地址。传文件接口 /api/file/confirm 返回的 permanentUrl（/api/file/perm-stream/:id），传空串表示清空头像',
    example: '/api/file/perm-stream/abc123',
  })
  avatar?: string;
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
  @Type(() => Number) // ✅ 自动将字符串转为数字
  @IsInt() // ✅ 验证是否为整数
  @Min(1) // ✅ 最小值为 1
  @ApiPropertyOptional({
    description: '页码（默认 1）',
    example: 1,
    default: 1,
  })
  page?: number;

  @IsOptional()
  @Type(() => Number) // ✅ 自动将字符串转为数字
  @IsInt() // ✅ 验证是否为整数
  @Min(1) // ✅ 最小值为 1
  @Max(100) // ✅ 最大值为 100
  @ApiPropertyOptional({ description: '每页数量', example: '10' })
  pageSize?: number;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  @ApiPropertyOptional({
    description: '是否在线（true=在线，false=离线，不传=全部）',
    example: true,
  })
  isOnline?: boolean;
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
