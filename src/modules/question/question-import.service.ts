import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Question, QuestionOption } from './question.entity';
import { QuestionType } from './enums/question-type.enum';
import { Difficulty } from './enums/difficulty.enum';
import { getTimeInt } from '@app/utils';

/**
 * 导入的试题数据格式
 */
export interface ImportQuestionData {
  title: string;
  type: string;
  content?: string;
  options?: string; // JSON字符串或逗号分隔的选项
  answer: string;
  score?: number;
  analysis?: string;
  difficulty?: string;
  isOptionsRandom?: boolean;
}

/**
 * 导入结果
 */
export interface ImportResult {
  success: number;
  failed: number;
  errors: Array<{ row: number; message: string }>;
}

@Injectable()
export class QuestionImportService {
  constructor(
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
  ) {}

  /**
   * 批量导入试题
   * @param data 试题数据数组
   * @param userId 用户ID
   * @returns 导入结果
   */
  async importQuestions(
    data: ImportQuestionData[],
    userId: string,
  ): Promise<ImportResult> {
    const result: ImportResult = {
      success: 0,
      failed: 0,
      errors: [],
    };

    for (let i = 0; i < data.length; i++) {
      const item = data[i];
      try {
        const question = await this.parseQuestionData(item, userId);
        await this.questionRepository.save(question);
        result.success++;
      } catch (error) {
        result.failed++;
        result.errors.push({
          row: i + 1,
          message: error.message || '导入失败',
        });
      }
    }

    return result;
  }

  /**
   * 解析试题数据
   */
  private async parseQuestionData(
    data: ImportQuestionData,
    userId: string,
  ): Promise<Question> {
    // 验证必填字段
    if (!data.title) {
      throw new Error('题目标题不能为空');
    }
    if (!data.type) {
      throw new Error('题型不能为空');
    }
    if (!data.answer) {
      throw new Error('正确答案不能为空');
    }

    // 验证题型
    const type = data.type.toUpperCase();
    if (!Object.values(QuestionType).includes(type as QuestionType)) {
      throw new Error(`不支持的题型: ${data.type}`);
    }

    // 解析选项（如果是选择题）
    let options: QuestionOption[] | undefined;
    if (type === QuestionType.SINGLE || type === QuestionType.MULTI) {
      options = this.parseOptions(data.options);
      if (!options || options.length < 2) {
        throw new Error('选择题至少需要2个选项');
      }
    }

    // 验证难度
    let difficulty = Difficulty.MEDIUM;
    if (data.difficulty) {
      const diff = data.difficulty.toUpperCase();
      if (Object.values(Difficulty).includes(diff as Difficulty)) {
        difficulty = diff as Difficulty;
      }
    }

    const question = new Question();
    question.title = data.title;
    question.type = type as QuestionType;
    question.content = data.content;
    question.options = options;
    question.answer = data.answer;
    question.score = data.score || 1;
    question.analysis = data.analysis;
    question.difficulty = difficulty;
    question.isOptionsRandom = data.isOptionsRandom || false;
    question.enabled = 'Y';
    question.createUserCode = userId;
    question.createTime = getTimeInt();
    question.updateTime = getTimeInt();

    return question;
  }

  /**
   * 解析选项
   * 支持格式：
   * 1. JSON: [{"key":"A","label":"选项A"},{"key":"B","label":"选项B"}]
   * 2. 简单格式：A.选项A|B.选项B|C.选项C
   */
  private parseOptions(optionsStr?: string): QuestionOption[] | undefined {
    if (!optionsStr) return undefined;

    // 尝试解析JSON
    try {
      const parsed = JSON.parse(optionsStr);
      if (Array.isArray(parsed)) {
        return parsed
          .map((item: any) => ({
            key: String(item.key || item.value || ''),
            label: String(item.label || item.text || ''),
          }))
          .filter((o) => o.key && o.label);
      }
    } catch {
      // 不是JSON格式，尝试其他格式
    }

    // 简单格式：A.选项A|B.选项B|C.选项C
    if (optionsStr.includes('|')) {
      return optionsStr
        .split('|')
        .map((item, index) => {
          const match = item.match(/^([A-Z])\.(.+)$/i);
          if (match) {
            return { key: match[1].toUpperCase(), label: match[2].trim() };
          }
          // 如果没有前缀，使用默认key
          const key = String.fromCharCode(65 + index); // A, B, C...
          return { key, label: item.trim() };
        })
        .filter((o) => o.label);
    }

    // 逗号分隔格式
    if (optionsStr.includes(',')) {
      return optionsStr
        .split(',')
        .map((item, index) => {
          const key = String.fromCharCode(65 + index);
          return { key, label: item.trim() };
        })
        .filter((o) => o.label);
    }

    return undefined;
  }

  /**
   * 导出试题为JSON
   * @param questionIds 试题ID数组，为空则导出所有
   * @returns 试题数据数组
   */
  async exportQuestions(questionIds?: string[]): Promise<ImportQuestionData[]> {
    const query = this.questionRepository
      .createQueryBuilder('question')
      .where('question.enabled = :enabled', { enabled: 'Y' });

    if (questionIds && questionIds.length > 0) {
      query.andWhere('question.id IN (:...ids)', { ids: questionIds });
    }

    const questions = await query.getMany();

    return questions.map((q) => ({
      title: q.title,
      type: q.type,
      content: q.content,
      options: q.options ? JSON.stringify(q.options) : undefined,
      answer: q.answer || '',
      score: q.score,
      analysis: q.analysis,
      difficulty: q.difficulty,
      isOptionsRandom: q.isOptionsRandom,
    }));
  }

  /**
   * 导出试题为Excel格式（CSV）
   * @param questionIds 试题ID数组
   * @returns CSV字符串
   */
  async exportQuestionsToCSV(questionIds?: string[]): Promise<string> {
    const questions = await this.exportQuestions(questionIds);

    // CSV 表头
    const headers = [
      '题目标题',
      '题型',
      '题目内容',
      '选项',
      '正确答案',
      '分值',
      '答案解析',
      '难度',
      '随机排列选项',
    ];

    // CSV 行
    const rows = questions.map((q) => [
      q.title,
      q.type,
      q.content || '',
      q.options || '',
      q.answer,
      q.score || 1,
      q.analysis || '',
      q.difficulty || 'MEDIUM',
      q.isOptionsRandom ? '是' : '否',
    ]);

    // 转换为CSV格式
    const csvContent = [
      headers.join(','),
      ...rows.map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','),
      ),
    ].join('\n');

    return csvContent;
  }
}
