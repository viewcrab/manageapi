import {
  IsNumber,
  IsString,
  IsOptional,
  MaxLength,
  IsArray,
  IsIn,
  IsNotEmpty,
  Validate,
  ValidatorConstraint,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PartialType } from '@nestjs/mapped-types';
import { Type, Transform } from 'class-transformer';
import { BILLING_SUMMARY_GROUP_KEYS } from './billing.constants';

/**
 * 自定义验证器：值可以是数字或数字字符串。
 *
 * ⚠️ `@ValidatorConstraint()` 不能省 —— class-validator 执行 `@Validate(X)` 时是按
 * 「已注册的约束类」查表的（ValidationExecutor 里 `getTargetValidatorConstraints`），
 * 而这张表只有 `@ValidatorConstraint()` 会写入。少这个装饰器，`@Validate` 匹配到空数组，
 * 校验函数**一次都不会被调用**且不报任何错：`value: 'abc'` 会被 @Transform 转成 NaN
 * 直接落库，`value: {}` 之类更是原样透传。这是「装饰器写了就等于校验了」的假象。
 */
@ValidatorConstraint({ name: 'isNumberOrNumericString', async: false })
class IsNumberOrNumericString {
  validate(value: any) {
    if (value === null || value === undefined || value === '') {
      return false;
    }
    // 如果是数字类型
    if (typeof value === 'number' && !isNaN(value)) {
      return true;
    }
    // 如果是字符串，尝试转换为数字
    if (typeof value === 'string') {
      const num = parseFloat(value);
      return !isNaN(num) && isFinite(num);
    }
    return false;
  }

  defaultMessage() {
    return 'value 必须是数字或数字字符串';
  }
}

export class CreateBillingDto {
  @ApiProperty({
    example: 128.5,
    description: '账单金额，可以是数字或数字字符串',
  })
  @IsNotEmpty({ message: '账单金额不能为空' })
  @Validate(IsNumberOrNumericString)
  @Transform(({ value }) => {
    // 将字符串转换为数字
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  value: number;

  @ApiProperty({
    example: '京东',
    description: '消费平台，如：京东、超市、天猫等, 支出时必填',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  platform?: string;

  @ApiPropertyOptional({
    example: '日用品',
    description:
      '消费分类（旧，快码值），已由 billingCategoryId 取代，仅过渡期兼容',
    deprecated: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  billingType?: string;

  @ApiPropertyOptional({
    example: 'bcX1y2Z3aB4cD5e6',
    description: '账单分类ID（新，推荐）；传空串等于不传（即清空分类）',
  })
  @IsOptional()
  /* 空串归一成 null。
     不归一的话它会被原样存进 billing_category_id：service 里两处都是
     `if (dto.billingCategoryId)`，空串是 falsy 所以绕过可见性校验，然后 `...dto`
     把 '' 写进列里。于是「没有分类」在库里有了 NULL 和 '' 两种写法，
     而 JOIN billing_category ON id = '' 永远匹配不上，读出来又是 null —— 三种状态来回漂。
     归一到 null 后语义只剩一种：null = 无分类，有值 = 指向该分类。 */
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? null : value,
  )
  @IsString()
  @MaxLength(16, { message: '账单分类ID不能超过16个字符' })
  billingCategoryId?: string | null;

  @ApiProperty({
    example: 'output',
    description: '收入：input, 支出：output, 默认output',
  })
  @IsString()
  @MaxLength(50)
  type?: string;

  @ApiPropertyOptional({
    example: '北京市朝阳区三里屯',
    description: '消费地址',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  @ApiPropertyOptional({ example: 116.407526, description: '经度 (lng)' })
  @IsOptional()
  @IsNumber()
  lng?: number;

  @ApiPropertyOptional({ example: 39.90403, description: '纬度 (lat)' })
  @IsOptional()
  @IsNumber()
  lat?: number;

  @ApiProperty({
    example: 1768362335,
    description: '账单发生时间,时间戳(秒)',
  })
  @IsNumber()
  billingTime: number; // 接收 ISO 字符串，如 "2026-01-14T10:00:00Z"

  @ApiPropertyOptional({
    example: '购买洗发水和牙膏',
    description: '账单备注说明',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  billingDesc?: string;

  @ApiPropertyOptional({
    example: '本人',
    description: '记账成员：本人、老婆、孩子等',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  member?: string;
}

export class CreateInputDto {
  @ApiProperty({
    example: 128.5,
    description: '收入金额，可以是数字或数字字符串',
  })
  @IsNotEmpty({ message: '收入金额不能为空' })
  @Validate(IsNumberOrNumericString)
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return parseFloat(value);
    }
    return value;
  })
  value: number;

  @ApiProperty({
    example: 1768362335,
    description: '收入时间,时间戳(秒)',
  })
  @IsNumber()
  billingTime: number;
}

/**
 * 更新账单：全部字段可选，只改传入的。
 *
 * ⚠️ 必须用 PartialType 而不是 extends CreateBillingDto —— 否则 value / type /
 * billingTime 会成为**必填**，`PUT /update` 退化成「整体替换」：想只改一个字段
 * 也得把整条账单回传，少传一个就 400（实测 `{id, billingCategoryId}` 会被
 * 「账单金额不能为空 / type must be a string / billingTime must be a number」拒掉）。
 * 这与 controller 里声明的「未传的字段保留原值」直接矛盾，也让「只清空分类」
 * 这种单字段操作没法用。
 */
export class UpdateBillingDto extends PartialType(CreateBillingDto) {
  @ApiProperty({
    example: 'uuid',
    description: '帐单id',
  })
  @IsString({ message: '账单ID必须是字符串' })
  @IsNotEmpty({ message: '账单ID不能为空' })
  id: string;
}

// 分页查询
export class QueryBillingDto {
  @ApiPropertyOptional({
    example: 1768362335,
    description: '账单时间起始,时间戳(秒)',
  })
  @IsOptional()
  @IsNumber()
  startTime?: number; // billingTime 起始

  @ApiPropertyOptional({
    example: 1768362335,
    description: '账单时间结束, 时间戳(秒)',
  })
  @IsOptional()
  @IsNumber()
  endTime?: number; // billingTime 结束

  @ApiPropertyOptional({
    example: ['京东', '超市'],
    description: '平台列表，精确匹配（多个）',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  platform?: string[]; // 多个平台精确匹配

  @ApiPropertyOptional({
    example: ['日用品', '食品'],
    description: '分类列表（旧，快码值），精确匹配（多个），仅过渡期兼容',
    type: [String],
    deprecated: true,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  billingType?: string[]; // 多个分类精确匹配（旧）

  @ApiPropertyOptional({
    example: ['bcX1y2Z3aB4cD5e6'],
    description: '账单分类ID列表，精确匹配（多个）；筛父分类会自动含其子分类',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  billingCategoryId?: string[];

  @ApiPropertyOptional({
    example: '北京',
    description: '地址模糊搜索关键词',
  })
  @IsOptional()
  @IsString()
  address?: string; // 地址模糊搜索

  @ApiPropertyOptional({
    example: 'INPUT',
    description: '收入还是支出',
  })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiProperty({
    example: 'user-123',
    description: '用户id可以不用传，会从登录中获取',
  })
  @IsString()
  @IsOptional()
  userId?: string; // 必须传用户 ID（前端从 token 获取）

  @ApiPropertyOptional({
    example: 'bcX1y2Z3aB4cD5e6',
    description:
      '家庭ID：传了则查该家庭全体已通过成员的账单（家庭账本），服务端会校验申请人是否属于该家庭，不是成员回 403',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64, { message: '家庭ID不能超过64个字符' })
  familyId?: string;

  /* ⚠️ 这里**刻意不提供** userIds / memberIds 这类「一组用户」的入参。
     前端只能传 familyId，由服务端反查出成员 userIds 再交给仓储层
     （见 FamilyService.listFamilyBillingUserIds）。直接接受 userIds 等于把
     「读谁的账」交给客户端决定 —— 任何登录用户都能拉全站账单。 */

  @ApiPropertyOptional({ example: 1, default: 1, description: '页码' })
  @IsOptional()
  @Type(() => Number)
  page: number = 1;

  @ApiPropertyOptional({ example: 10, default: 10, description: '每页数量' })
  @IsOptional()
  @Type(() => Number)
  pageSize: number = 10;
}

export class BillingSummaryDto {
  @ApiProperty({ example: 'user-123', description: '用户ID' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({
    example: 'platform',
    description:
      '汇总类型：platform / billingType（旧）/ billingCategoryId（新）',
    enum: BILLING_SUMMARY_GROUP_KEYS,
  })
  @IsIn(BILLING_SUMMARY_GROUP_KEYS, {
    message: `汇总类型只能是 ${BILLING_SUMMARY_GROUP_KEYS.join(' / ')}`,
  })
  type: 'platform' | 'billingType' | 'billingCategoryId';

  @ApiPropertyOptional({
    example: 1768362335,
    description: '开始时间（包含）时间戳(秒)',
  })
  @Type(() => Number)
  @IsOptional()
  startTime?: number;

  @ApiPropertyOptional({
    example: 1768362335,
    description: '结束时间（包含）时间戳(秒)',
  })
  @Type(() => Number)
  @IsOptional()
  endTime?: number;
}
