import {
  IsArray,
  IsString,
  IsOptional,
  ValidateNested,
  MaxLength,
  ArrayMaxSize,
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
