import {
  IsArray,
  IsString,
  IsOptional,
  ValidateNested,
  MaxLength,
  ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';

/** 单条消息最大字符数（防止超大消息消耗巨额 token / DoS） */
const MAX_MESSAGE_LENGTH = 5000;
/** 单次对话最多消息条数（防止上下文窗口撑爆） */
const MAX_MESSAGES_COUNT = 50;

/**
 * AI SDK v4 UIMessage part（文本部分）
 */
class UIMessagePartDto {
  @IsString()
  @MaxLength(200, { message: 'part.type 过长' })
  type: string;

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
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: '消息 id 过长' })
  id?: string;

  @IsString()
  @MaxLength(20, { message: 'role 值过长' })
  role: 'system' | 'user' | 'assistant';

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100, { message: 'parts 数组过大' })
  @ValidateNested({ each: true })
  @Type(() => UIMessagePartDto)
  parts?: UIMessagePartDto[];

  @IsOptional()
  @IsString()
  @MaxLength(MAX_MESSAGE_LENGTH, { message: '单条消息内容过长' })
  content?: string;
}

export class ChatDto {
  @IsArray()
  @ArrayMaxSize(MAX_MESSAGES_COUNT, { message: `消息数量不能超过 ${MAX_MESSAGES_COUNT} 条` })
  @ValidateNested({ each: true })
  @Type(() => UIMessageDto)
  messages: UIMessageDto[];
}
