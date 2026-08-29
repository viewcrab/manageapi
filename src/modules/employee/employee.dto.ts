// src/modules/employee/employee.dto.ts
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsDateString,
  IsEmail,
  IsIn,
  MaxLength,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ATTACHMENT_CATEGORY } from './employee.constants';

const ATTACHMENT_CATEGORY_VALUES = Object.values(ATTACHMENT_CATEGORY);

/** 创建员工 DTO */
export class CreateEmployeeDto {
  @ApiProperty({
    description: '用户ID（关联 user.id）',
    example: 'nanoid_16_chars',
  })
  @IsNotEmpty({ message: 'userId 不能为空' })
  @IsString({ message: 'userId 必须是字符串' })
  userId: string;

  @ApiPropertyOptional({
    description: '工号（不传则自动生成）',
    example: 'EMP26000001',
  })
  @IsOptional()
  @IsString({ message: 'employeeNo 必须是字符串' })
  @MaxLength(32, { message: 'employeeNo 不能超过32个字符' })
  employeeNo?: string;

  @ApiProperty({ description: '入职日期', example: '2026-01-01' })
  @IsNotEmpty({ message: 'entryDate 不能为空' })
  @IsDateString({}, { message: 'entryDate 必须是日期字符串 YYYY-MM-DD' })
  entryDate: string;

  @ApiPropertyOptional({
    description: '岗位编码（POSITION 快码 value）',
    example: 'BACKEND',
  })
  @IsOptional()
  @IsString({ message: 'positionCode 必须是字符串' })
  @MaxLength(50, { message: 'positionCode 不能超过50个字符' })
  positionCode?: string;

  @ApiPropertyOptional({
    description: '职级编码（POSITION_LEVEL 快码 value）',
    example: 'P6',
  })
  @IsOptional()
  @IsString({ message: 'positionLevelCode 必须是字符串' })
  @MaxLength(50, { message: 'positionLevelCode 不能超过50个字符' })
  positionLevelCode?: string;

  @ApiPropertyOptional({ description: '架构节点ID', example: 'arch_0001' })
  @IsOptional()
  @IsString({ message: 'architectureId 必须是字符串' })
  architectureId?: string;

  @ApiPropertyOptional({
    description: '直属上级用户ID',
    example: 'nanoid_16_chars',
  })
  @IsOptional()
  @IsString({ message: 'supervisorId 必须是字符串' })
  supervisorId?: string;

  @ApiPropertyOptional({ description: '工作电话', example: '010-88886666' })
  @IsOptional()
  @IsString({ message: 'workPhone 必须是字符串' })
  @MaxLength(20, { message: 'workPhone 不能超过20个字符' })
  workPhone?: string;

  @ApiPropertyOptional({ description: '工作邮箱', example: 'zhangsan@itv.com' })
  @IsOptional()
  @IsEmail({}, { message: 'workEmail 格式不正确' })
  @MaxLength(100, { message: 'workEmail 不能超过100个字符' })
  workEmail?: string;

  @ApiPropertyOptional({
    description: '银行卡号（将 AES-256-GCM 加密存储）',
    example: '6222021234567890',
  })
  @IsOptional()
  @IsString({ message: 'bankCardNo 必须是字符串' })
  bankCardNo?: string;

  @ApiPropertyOptional({ description: '开户银行', example: '中国工商银行' })
  @IsOptional()
  @IsString({ message: 'bankName 必须是字符串' })
  @MaxLength(100, { message: 'bankName 不能超过100个字符' })
  bankName?: string;

  @ApiPropertyOptional({ description: '开户支行', example: '北京海淀支行' })
  @IsOptional()
  @IsString({ message: 'bankBranch 必须是字符串' })
  @MaxLength(200, { message: 'bankBranch 不能超过200个字符' })
  bankBranch?: string;

  @ApiPropertyOptional({ description: '开户姓名', example: '张三' })
  @IsOptional()
  @IsString({ message: 'bankAccountName 必须是字符串' })
  @MaxLength(100, { message: 'bankAccountName 不能超过100个字符' })
  bankAccountName?: string;

  @ApiPropertyOptional({ description: '开户省份', example: '北京市' })
  @IsOptional()
  @IsString({ message: 'bankProvince 必须是字符串' })
  @MaxLength(50, { message: 'bankProvince 不能超过50个字符' })
  bankProvince?: string;

  @ApiPropertyOptional({ description: '开户城市', example: '北京市' })
  @IsOptional()
  @IsString({ message: 'bankCity 必须是字符串' })
  @MaxLength(50, { message: 'bankCity 不能超过50个字符' })
  bankCity?: string;

  @ApiPropertyOptional({ description: '紧急联系人', example: '李四' })
  @IsOptional()
  @IsString({ message: 'emergencyContact 必须是字符串' })
  @MaxLength(100, { message: 'emergencyContact 不能超过100个字符' })
  emergencyContact?: string;

  @ApiPropertyOptional({ description: '紧急联系电话', example: '13800138000' })
  @IsOptional()
  @IsString({ message: 'emergencyPhone 必须是字符串' })
  @MaxLength(20, { message: 'emergencyPhone 不能超过20个字符' })
  emergencyPhone?: string;

  @ApiPropertyOptional({ description: '紧急联系人关系', example: '配偶' })
  @IsOptional()
  @IsString({ message: 'emergencyRelation 必须是字符串' })
  @MaxLength(50, { message: 'emergencyRelation 不能超过50个字符' })
  emergencyRelation?: string;
}

/** 更新员工 DTO：继承创建字段（全部可选）+ status / resignDate */
export class UpdateEmployeeDto {
  @ApiProperty({ description: '员工用户ID', example: 'nanoid_16_chars' })
  @IsNotEmpty({ message: 'userId 不能为空' })
  @IsString({ message: 'userId 必须是字符串' })
  userId: string;

  @ApiPropertyOptional({ description: '工号', example: 'EMP26000001' })
  @IsOptional()
  @IsString({ message: 'employeeNo 必须是字符串' })
  @MaxLength(32, { message: 'employeeNo 不能超过32个字符' })
  employeeNo?: string;

  @ApiPropertyOptional({ description: '入职日期', example: '2026-01-01' })
  @IsOptional()
  @IsDateString({}, { message: 'entryDate 必须是日期字符串 YYYY-MM-DD' })
  entryDate?: string;

  @ApiPropertyOptional({
    description: '状态',
    enum: ['probation', 'active', 'resigned'],
  })
  @IsOptional()
  @IsIn(['probation', 'active', 'resigned'], { message: 'status 不合法' })
  status?: string;

  @ApiPropertyOptional({ description: '离职日期', example: '2026-06-30' })
  @IsOptional()
  @IsDateString({}, { message: 'resignDate 必须是日期字符串 YYYY-MM-DD' })
  resignDate?: string;

  @ApiPropertyOptional({
    description: '岗位编码（POSITION 快码 value）',
    example: 'BACKEND',
  })
  @IsOptional()
  @IsString({ message: 'positionCode 必须是字符串' })
  @MaxLength(50, { message: 'positionCode 不能超过50个字符' })
  positionCode?: string;

  @ApiPropertyOptional({
    description: '职级编码（POSITION_LEVEL 快码 value）',
    example: 'P6',
  })
  @IsOptional()
  @IsString({ message: 'positionLevelCode 必须是字符串' })
  @MaxLength(50, { message: 'positionLevelCode 不能超过50个字符' })
  positionLevelCode?: string;

  @ApiPropertyOptional({ description: '架构节点ID', example: 'arch_0001' })
  @IsOptional()
  @IsString({ message: 'architectureId 必须是字符串' })
  architectureId?: string;

  @ApiPropertyOptional({
    description: '直属上级用户ID',
    example: 'nanoid_16_chars',
  })
  @IsOptional()
  @IsString({ message: 'supervisorId 必须是字符串' })
  supervisorId?: string;

  @ApiPropertyOptional({ description: '工作电话', example: '010-88886666' })
  @IsOptional()
  @IsString({ message: 'workPhone 必须是字符串' })
  @MaxLength(20, { message: 'workPhone 不能超过20个字符' })
  workPhone?: string;

  @ApiPropertyOptional({ description: '工作邮箱', example: 'zhangsan@itv.com' })
  @IsOptional()
  @IsEmail({}, { message: 'workEmail 格式不正确' })
  @MaxLength(100, { message: 'workEmail 不能超过100个字符' })
  workEmail?: string;

  @ApiPropertyOptional({
    description: '银行卡号（将 AES-256-GCM 加密存储）',
    example: '6222021234567890',
  })
  @IsOptional()
  @IsString({ message: 'bankCardNo 必须是字符串' })
  bankCardNo?: string;

  @ApiPropertyOptional({ description: '开户银行', example: '中国工商银行' })
  @IsOptional()
  @IsString({ message: 'bankName 必须是字符串' })
  @MaxLength(100, { message: 'bankName 不能超过100个字符' })
  bankName?: string;

  @ApiPropertyOptional({ description: '开户支行', example: '北京海淀支行' })
  @IsOptional()
  @IsString({ message: 'bankBranch 必须是字符串' })
  @MaxLength(200, { message: 'bankBranch 不能超过200个字符' })
  bankBranch?: string;

  @ApiPropertyOptional({ description: '开户姓名', example: '张三' })
  @IsOptional()
  @IsString({ message: 'bankAccountName 必须是字符串' })
  @MaxLength(100, { message: 'bankAccountName 不能超过100个字符' })
  bankAccountName?: string;

  @ApiPropertyOptional({ description: '开户省份', example: '北京市' })
  @IsOptional()
  @IsString({ message: 'bankProvince 必须是字符串' })
  @MaxLength(50, { message: 'bankProvince 不能超过50个字符' })
  bankProvince?: string;

  @ApiPropertyOptional({ description: '开户城市', example: '北京市' })
  @IsOptional()
  @IsString({ message: 'bankCity 必须是字符串' })
  @MaxLength(50, { message: 'bankCity 不能超过50个字符' })
  bankCity?: string;

  @ApiPropertyOptional({ description: '紧急联系人', example: '李四' })
  @IsOptional()
  @IsString({ message: 'emergencyContact 必须是字符串' })
  @MaxLength(100, { message: 'emergencyContact 不能超过100个字符' })
  emergencyContact?: string;

  @ApiPropertyOptional({ description: '紧急联系电话', example: '13800138000' })
  @IsOptional()
  @IsString({ message: 'emergencyPhone 必须是字符串' })
  @MaxLength(20, { message: 'emergencyPhone 不能超过20个字符' })
  emergencyPhone?: string;

  @ApiPropertyOptional({ description: '紧急联系人关系', example: '配偶' })
  @IsOptional()
  @IsString({ message: 'emergencyRelation 必须是字符串' })
  @MaxLength(50, { message: 'emergencyRelation 不能超过50个字符' })
  emergencyRelation?: string;
}

/** 离职 DTO */
export class ResignEmployeeDto {
  @ApiPropertyOptional({ description: '离职原因备注', example: '个人原因' })
  @IsOptional()
  @IsString({ message: 'reason 必须是字符串' })
  @MaxLength(500, { message: 'reason 不能超过500个字符' })
  reason?: string;
}

/** 列表查询 DTO */
export class QueryEmployeeDto {
  @ApiPropertyOptional({
    description: '通用关键字（OR 匹配工号/姓名/账号）',
    example: '张',
  })
  @IsOptional()
  @IsString({ message: 'keyword 必须是字符串' })
  keyword?: string;

  @ApiPropertyOptional({ description: '架构节点ID', example: 'arch_0001' })
  @IsOptional()
  @IsString({ message: 'architectureId 必须是字符串' })
  architectureId?: string;

  @ApiPropertyOptional({
    description: '状态',
    enum: ['probation', 'active', 'resigned'],
  })
  @IsOptional()
  @IsIn(['probation', 'active', 'resigned'], { message: 'status 不合法' })
  status?: string;

  @ApiPropertyOptional({ description: '岗位编码', example: 'BACKEND' })
  @IsOptional()
  @IsString({ message: 'positionCode 必须是字符串' })
  positionCode?: string;

  @ApiPropertyOptional({
    description: '入职日期起（含）',
    example: '2026-01-01',
  })
  @IsOptional()
  @IsDateString({}, { message: 'entryDateStart 必须是日期字符串' })
  entryDateStart?: string;

  @ApiPropertyOptional({
    description: '入职日期止（含）',
    example: '2026-12-31',
  })
  @IsOptional()
  @IsDateString({}, { message: 'entryDateEnd 必须是日期字符串' })
  entryDateEnd?: string;

  @ApiPropertyOptional({
    description: '页码（默认 1）',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    description: '每页数量（默认 10，最大 100）',
    example: 10,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;

  @ApiPropertyOptional({
    description: '排序字段',
    enum: ['entryDate', 'gmtModified', 'employeeNo'],
  })
  @IsOptional()
  @IsIn(['entryDate', 'gmtModified', 'employeeNo'], {
    message: 'sortBy 不合法',
  })
  sortBy?: string;

  @ApiPropertyOptional({
    description: '排序方向',
    enum: ['asc', 'desc'],
    default: 'desc',
  })
  @IsOptional()
  @IsIn(['asc', 'desc'], { message: 'sortOrder 不合法' })
  sortOrder?: 'asc' | 'desc';
}

/** 上传附件 DTO */
export class UploadAttachmentDto {
  @ApiProperty({ description: '员工用户ID', example: 'nanoid_16_chars' })
  @IsNotEmpty({ message: 'userId 不能为空' })
  @IsString({ message: 'userId 必须是字符串' })
  userId: string;

  @ApiProperty({
    description: '文件ID（file_record.id）',
    example: 'nanoid_16_chars',
  })
  @IsNotEmpty({ message: 'fileId 不能为空' })
  @IsString({ message: 'fileId 必须是字符串' })
  fileId: string;

  @ApiProperty({
    description: '附件分类',
    enum: ATTACHMENT_CATEGORY_VALUES,
    example: 'id_card',
  })
  @IsNotEmpty({ message: 'category 不能为空' })
  @IsIn(ATTACHMENT_CATEGORY_VALUES, { message: 'category 不合法' })
  category: string;

  @ApiPropertyOptional({ description: '备注', example: '身份证正反面' })
  @IsOptional()
  @IsString({ message: 'description 必须是字符串' })
  @MaxLength(500, { message: 'description 不能超过500个字符' })
  description?: string;

  @ApiPropertyOptional({
    description: '是否必填',
    example: true,
    default: false,
  })
  @IsOptional()
  isRequired?: boolean;
}

/** 检查用户可用 DTO */
export class CheckUserDto {
  @ApiProperty({ description: '用户ID', example: 'nanoid_16_chars' })
  @IsNotEmpty({ message: 'userId 不能为空' })
  @IsString({ message: 'userId 必须是字符串' })
  userId: string;
}
