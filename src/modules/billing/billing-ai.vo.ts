import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 识别结果 VO —— /api/billings/ai/parse-image 与 /parse-voice 共用同一个形状。
 *
 * 字段刻意与「记一笔」表单一一对应（前端拿到就 setAmount/setCatId… 直接预填），
 * 前端不认识的额外信息（原文、来源、提示）单独放，方便排查识别质量问题。
 */
export class BillAiParseVo {
  @ApiPropertyOptional({
    description: '识别出的金额；没识别到时**不返回该字段**（前端让用户手填）',
  })
  amount?: number;

  @ApiProperty({
    description: '收支方向',
    enum: ['INPUT', 'OUTPUT'],
    example: 'OUTPUT',
  })
  type: 'INPUT' | 'OUTPUT';

  @ApiProperty({
    description: '账单发生时间（秒级时间戳）',
    example: 1789000000,
  })
  billingTime: number;

  @ApiProperty({
    description: '匹配到的分类 id；没把握时为 null（前端不预选）',
    nullable: true,
  })
  categoryId: string | null;

  @ApiProperty({
    description: '匹配到的分类名（仅用于提示文案）',
    nullable: true,
  })
  categoryName: string | null;

  @ApiProperty({ description: '备注/商户，识别不到为空串' })
  desc: string;

  @ApiProperty({ description: '识别来源', enum: ['ocr', 'asr'] })
  source: 'ocr' | 'asr';

  @ApiProperty({
    description: 'high=金额与分类都识别到了；low=有字段落空，需重点核对',
    enum: ['high', 'low'],
  })
  confidence: 'high' | 'low';

  @ApiProperty({
    description: '给用户看的提示（如「没识别出金额，请手动填写」）',
    type: [String],
  })
  warnings: string[];

  @ApiProperty({
    description: '原始识别文本（图片：模型照抄的整页原文 / 语音：ASR 转写），供用户核对',
  })
  rawText: string;
}
