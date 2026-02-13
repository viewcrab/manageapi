import { IsString, IsOptional, IsNumber, IsBoolean, IsArray, ValidateNested, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 试卷试题项DTO
 */
export class PaperQuestionItemDto {
  @ApiProperty({ description: '试题ID' })
  @IsString()
  questionId: string;

  @ApiPropertyOptional({ description: '排序', example: 0 })
  @IsOptional()
  @IsNumber()
  sort?: number;

  @ApiProperty({ description: '分值', example: 2 })
  @IsNumber()
  @Min(0.5)
  @Max(100)
  score: number;
}

/**
 * 创建试卷DTO
 */
export class CreateExamPaperDto {
  @ApiProperty({ description: '试卷标题', example: '2024年JavaScript基础测试' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: '试卷描述', example: '本试卷主要考察JavaScript基础知识' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '总分', example: 100 })
  @IsOptional()
  @IsNumber()
  totalScore?: number;

  @ApiPropertyOptional({ description: '及格分数', example: 60 })
  @IsOptional()
  @IsNumber()
  passScore?: number;

  @ApiPropertyOptional({ description: '考试时长(分钟)', example: 90 })
  @IsOptional()
  @IsNumber()
  timeLimit?: number;

  @ApiPropertyOptional({ description: '是否随机排列题目顺序', example: false })
  @IsOptional()
  @IsBoolean()
  isQuestionRandom?: boolean;

  @ApiProperty({ description: '试卷试题列表', type: [PaperQuestionItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PaperQuestionItemDto)
  questions: PaperQuestionItemDto[];
}

/**
 * 更新试卷DTO
 */
export class UpdateExamPaperDto extends CreateExamPaperDto {
  @ApiProperty({ description: '试卷ID' })
  @IsString()
  id: string;
}

/**
 * 查询试卷DTO
 */
export class QueryExamPaperDto {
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

  @ApiPropertyOptional({ description: '关键词搜索' })
  @IsOptional()
  @IsString()
  keyword?: string;
}

/**
 * 开始考试返回的试题DTO（包含随机排列的选项）
 */
export class ExamQuestionDto {
  @ApiProperty({ description: '关联ID' })
  id: string;

  @ApiProperty({ description: '试题ID' })
  questionId: string;

  @ApiProperty({ description: '题目标题' })
  title: string;

  @ApiProperty({ description: '题型' })
  type: string;

  @ApiProperty({ description: '题目内容' })
  content?: string;

  @ApiProperty({ description: '选项' })
  options?: any[];

  @ApiProperty({ description: '分值' })
  score: number;

  @ApiProperty({ description: '难度' })
  difficulty: string;

  @ApiProperty({ description: '选项随机排列顺序' })
  optionOrder?: number[];
}

/**
 * 提交答案DTO
 */
export class SubmitAnswerDto {
  @ApiProperty({ description: '考试记录ID' })
  @IsString()
  recordId: string;

  @ApiProperty({ description: '答题列表', type: [Object] })
  @IsArray()
  answers: {
    questionId: string;
    answer: string;
    optionOrder?: number[];
  }[];
}

/**
 * 批改问答题DTO
 */
export class GradeEssayDto {
  @ApiProperty({ description: '答题记录ID' })
  @IsString()
  answerId: string;

  @ApiProperty({ description: '得分', example: 8 })
  @IsNumber()
  @Min(0)
  score: number;

  @ApiPropertyOptional({ description: '评语', example: '答案基本正确，但缺少细节' })
  @IsOptional()
  @IsString()
  comment?: string;
}
