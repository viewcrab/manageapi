import {
  IsString,
  IsEnum,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { QuestionType } from './enums/question-type.enum';
import { Difficulty } from './enums/difficulty.enum';
import { QuestionOption } from './question.entity';

/**
 * 创建试题DTO
 */
export class CreateQuestionDto {
  @ApiProperty({
    description: '题目标题',
    example: '以下哪个是JavaScript的数据类型？',
  })
  @IsString()
  title: string;

  @ApiProperty({
    description: '题型',
    enum: QuestionType,
    example: QuestionType.SINGLE,
  })
  @IsEnum(QuestionType)
  type: QuestionType;

  @ApiPropertyOptional({ description: '题目内容', example: '请选择正确的答案' })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: '选项（用于选择题）', type: [Object] })
  @IsOptional()
  @IsArray()
  options?: QuestionOption[];

  @ApiPropertyOptional({ description: '正确答案', example: 'A' })
  @IsOptional()
  @IsString()
  answer?: string;

  @ApiPropertyOptional({ description: '分值', example: 2 })
  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(100)
  @Type(() => Number)
  score?: number;

  @ApiPropertyOptional({
    description: '答案解析',
    example: 'JavaScript有7种基本数据类型...',
  })
  @IsOptional()
  @IsString()
  analysis?: string;

  @ApiPropertyOptional({
    description: '难度',
    enum: Difficulty,
    example: Difficulty.MEDIUM,
  })
  @IsOptional()
  @IsEnum(Difficulty)
  difficulty?: Difficulty;

  @ApiPropertyOptional({ description: '分类ID' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ description: '是否随机排列选项', example: false })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isOptionsRandom?: boolean;
}

/**
 * 更新试题DTO
 */
export class UpdateQuestionDto extends CreateQuestionDto {
  @ApiProperty({ description: '试题ID' })
  @IsString()
  id: string;
}

/**
 * 查询试题DTO
 */
export class QueryQuestionDto {
  @ApiPropertyOptional({ description: '页码', example: 1 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  page?: number;

  @ApiPropertyOptional({ description: '每页数量', example: 10 })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  pageSize?: number;

  @ApiPropertyOptional({ description: '题型', enum: QuestionType })
  @IsOptional()
  @IsEnum(QuestionType)
  type?: QuestionType;

  @ApiPropertyOptional({ description: '难度', enum: Difficulty })
  @IsOptional()
  @IsEnum(Difficulty)
  difficulty?: Difficulty;

  @ApiPropertyOptional({ description: '分类ID' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ description: '关键词搜索' })
  @IsOptional()
  @IsString()
  keyword?: string;
}
