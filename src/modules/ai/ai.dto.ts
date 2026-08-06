import { IsArray, IsString, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * AI SDK v4 UIMessage part（文本部分）
 */
class UIMessagePartDto {
  @IsString()
  type: string;

  @IsOptional()
  @IsString()
  text?: string;
}

/**
 * AI SDK v4 UIMessage：{ id, role, parts: [{type:'text', text}] }
 * 同时兼容旧 v3 的 { role, content } 格式
 */
export class UIMessageDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  role: 'system' | 'user' | 'assistant';

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UIMessagePartDto)
  parts?: UIMessagePartDto[];

  @IsOptional()
  @IsString()
  content?: string;
}

export class ChatDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UIMessageDto)
  messages: UIMessageDto[];
}
