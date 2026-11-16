import {
  IsArray,
  IsString,
  IsOptional,
  IsObject,
  ValidateNested,
  MaxLength,
  ArrayMaxSize,
  Allow,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** 单条消息最大字符数（防止超大消息消耗巨额 token / DoS） */
const MAX_MESSAGE_LENGTH = 5000;
/** 单次对话最多消息条数（防止上下文窗口撑爆） */
const MAX_MESSAGES_COUNT = 50;

/**
 * AI SDK v4 UIMessage part（文本部分）
 */
class UIMessagePartDto {
  @ApiProperty({ description: '消息片段类型，固定为 text' })
  @IsString()
  @MaxLength(200, { message: 'part.type 过长' })
  type: string;

  @ApiPropertyOptional({ description: '文本内容' })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_MESSAGE_LENGTH, { message: '单条消息内容过长' })
  text?: string;

  /**
   * 以下为 AI SDK v6+ 的 UIMessagePart 内部字段，业务不用；
   * 声明出来只为通过 forbidNonWhitelisted，避免客户端升级即 400。
   */
  @ApiPropertyOptional({ description: '片段状态（AI SDK，忽略）' })
  @IsOptional()
  @IsString()
  @MaxLength(20, { message: 'part.state 过长' })
  state?: string;

  @ApiPropertyOptional({ description: '提供方元数据（AI SDK，忽略）' })
  @IsOptional()
  @IsObject()
  providerMetadata?: Record<string, unknown>;
}

/**
 * AI SDK v4 UIMessage：{ id, role, parts: [{type:'text', text}] }
 * 同时兼容旧 v3 的 { role, content } 格式
 */
export class UIMessageDto {
  @ApiPropertyOptional({ description: '消息唯一 ID（可选）' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: '消息 id 过长' })
  id?: string;

  /** AI SDK 消息元数据（形状任意，纯透传/忽略） */
  @ApiPropertyOptional({ description: '消息元数据（AI SDK，忽略）' })
  @Allow()
  metadata?: unknown;

  @ApiProperty({
    description: '消息角色',
    enum: ['system', 'user', 'assistant'],
    example: 'user',
  })
  @IsString()
  @MaxLength(20, { message: 'role 值过长' })
  role: 'system' | 'user' | 'assistant';

  @ApiPropertyOptional({
    description: 'AI SDK v4 消息片段数组（优先使用 parts[].text）',
    type: () => [UIMessagePartDto],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100, { message: 'parts 数组过大' })
  @ValidateNested({ each: true })
  @Type(() => UIMessagePartDto)
  parts?: UIMessagePartDto[];

  @ApiPropertyOptional({
    description: '兼容旧版 v3 的纯文本内容（与 parts 二选一）',
  })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_MESSAGE_LENGTH, { message: '单条消息内容过长' })
  content?: string;
}

export class ChatDto {
  /**
   * AI SDK v5+（ai@7）的 ChatTransport 默认会在请求体里额外带
   * `{ id, trigger, messageId }`。全局 ValidationPipe 开了
   * forbidNonWhitelisted，不声明这些字段客户端会直接 400。
   * 这里显式白名单化，但对业务无意义，仅做兼容。
   */
  @ApiPropertyOptional({ description: 'AI SDK 会话 ID（客户端自动附带，忽略）' })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'id 过长' })
  id?: string;

  @ApiPropertyOptional({
    description: 'AI SDK 提交类型（submit-message / regenerate-message，忽略）',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40, { message: 'trigger 过长' })
  trigger?: string;

  @ApiPropertyOptional({ description: 'AI SDK 重新生成的目标消息 ID（忽略）' })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'messageId 过长' })
  messageId?: string;

  @ApiProperty({
    description: '对话消息列表（按时间正序），单次最多 50 条',
    type: () => [UIMessageDto],
  })
  @IsArray()
  @ArrayMaxSize(MAX_MESSAGES_COUNT, {
    message: `消息数量不能超过 ${MAX_MESSAGES_COUNT} 条`,
  })
  @ValidateNested({ each: true })
  @Type(() => UIMessageDto)
  messages: UIMessageDto[];
}
