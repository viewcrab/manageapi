import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, In } from 'typeorm';
import { Question, QuestionOption } from './question.entity';
import { ExamPaperQuestion } from './exam-paper-question.entity';
import {
  CreateQuestionDto,
  UpdateQuestionDto,
  QueryQuestionDto,
} from './question.dto';
import { QuestionType } from './enums/question-type.enum';
import { getTimeInt } from '@app/utils';

/**
 * 选项随机排列结果
 */
export interface ShuffledQuestion {
  question: Question;
  optionOrder: number[];
  shuffledOptions?: QuestionOption[];
}

@Injectable()
export class QuestionService {
  constructor(
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
    @InjectRepository(ExamPaperQuestion)
    private examPaperQuestionRepository: Repository<ExamPaperQuestion>,
  ) {}

  /**
   * 创建试题
   */
  async create(dto: CreateQuestionDto, userId: string): Promise<Question> {
    const question = this.questionRepository.create({
      ...dto,
      createUserCode: userId,
      createTime: getTimeInt(),
      updateTime: getTimeInt(),
    });

    return this.questionRepository.save(question);
  }

  /**
   * 更新试题
   */
  async update(dto: UpdateQuestionDto): Promise<Question> {
    const question = await this.questionRepository.findOne({
      where: { id: dto.id },
    });

    if (!question) {
      throw new NotFoundException('试题不存在');
    }

    Object.assign(question, {
      ...dto,
      updateTime: getTimeInt(),
    });

    return this.questionRepository.save(question);
  }

  /**
   * 删除试题
   */
  async delete(id: string): Promise<void> {
    // 检查试题是否被试卷使用
    const usedCount = await this.examPaperQuestionRepository.count({
      where: { questionId: id },
    });

    if (usedCount > 0) {
      throw new BadRequestException('该试题已被试卷使用，无法删除');
    }

    const result = await this.questionRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('试题不存在');
    }
  }

  /**
   * 批量删除试题
   */
  async batchDelete(ids: string[]): Promise<void> {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('请选择要删除的试题');
    }

    // 检查是否有试题被试卷使用
    const usedQuestions = await this.examPaperQuestionRepository.find({
      where: { questionId: In(ids) },
      relations: ['question', 'examPaper'],
    });

    if (usedQuestions.length > 0) {
      const usedTitles = usedQuestions
        .map((uq) => uq.question?.title || uq.questionId)
        .slice(0, 5);
      const more =
        usedQuestions.length > 5 ? `等${usedQuestions.length}道` : '';
      throw new BadRequestException(
        `试题"${usedTitles.join('、')}${more}"已被试卷使用，无法删除`,
      );
    }

    const result = await this.questionRepository.delete({
      id: In(ids),
    });

    if (result.affected === 0) {
      throw new NotFoundException('试题不存在');
    }
  }

  /**
   * 获取试题详情
   */
  async findById(id: string): Promise<Question> {
    const question = await this.questionRepository.findOne({
      where: { id, enabled: 'Y' },
    });

    if (!question) {
      throw new NotFoundException('试题不存在');
    }

    return question;
  }

  /**
   * 查询试题列表
   */
  async findAll(dto: QueryQuestionDto) {
    const {
      page = 1,
      pageSize = 10,
      type,
      difficulty,
      categoryId,
      keyword,
    } = dto;

    const where: any = { enabled: 'Y' };

    if (type) {
      where.type = type;
    }

    if (difficulty) {
      where.difficulty = difficulty;
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (keyword) {
      where.title = Like(`%${keyword}%`);
    }

    const [list, total] = await this.questionRepository.findAndCount({
      where,
      order: { createTime: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 随机排列选项
   * @param questions 试题列表
   * @param seed 随机种子（可选，用于保证同一用户的随机顺序一致）
   * @returns 随机排列后的试题和选项顺序
   */
  shuffleOptions(questions: Question[], seed?: string): ShuffledQuestion[] {
    return questions.map((question) => {
      // 只有选择题且设置了随机排列才进行处理
      if (
        (question.type !== QuestionType.SINGLE &&
          question.type !== QuestionType.MULTI) ||
        !question.isOptionsRandom ||
        !question.options ||
        question.options.length <= 1
      ) {
        return {
          question,
          optionOrder: question.options
            ? question.options.map((_, idx) => idx)
            : [],
        };
      }

      // 生成随机顺序
      const order = this.generateRandomOrder(question.options.length, seed);

      // 根据新顺序重排选项
      const shuffledOptions = order.map((idx) => question.options![idx]);

      return {
        question: {
          ...question,
          options: shuffledOptions,
        },
        optionOrder: order,
        shuffledOptions,
      };
    });
  }

  /**
   * 生成随机顺序
   * @param length 数组长度
   * @param seed 随机种子
   * @returns 随机顺序数组
   */
  private generateRandomOrder(length: number, seed?: string): number[] {
    const order = Array.from({ length }, (_, i) => i);

    // 使用 Fisher-Yates 洗牌算法
    for (let i = length - 1; i > 0; i--) {
      const j = seed
        ? this.seededRandom(i + 1, seed + i)
        : Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    return order;
  }

  /**
   * 基于种子的伪随机数生成器
   */
  private seededRandom(max: number, seed: string): number {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      const char = seed.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash) % max;
  }

  /**
   * 根据选项顺序获取正确答案
   * @param question 试题
   * @param optionOrder 选项随机顺序
   * @returns 正确答案在新顺序中的key
   */
  getCorrectAnswerWithOrder(question: Question, optionOrder: number[]): string {
    if (!question.options || !question.answer) {
      return question.answer || '';
    }

    // 找到正确答案在原始选项中的索引
    const originalIndex = question.options.findIndex(
      (opt) => opt.key === question.answer,
    );

    if (originalIndex === -1) {
      return question.answer;
    }

    // 找到正确答案在新顺序中的位置
    const newIndex = optionOrder.indexOf(originalIndex);

    // 返回新顺序中对应位置的选项key
    return question.options[newIndex]?.key || question.answer;
  }

  /**
   * 将用户的答案转换为原始答案
   * @param question 试题
   * @param optionOrder 选项随机顺序
   * @param userAnswer 用户选择的答案（新顺序中的key）
   * @returns 原始答案key
   */
  convertUserAnswerToOriginal(
    question: Question,
    optionOrder: number[],
    userAnswer: string,
  ): string {
    if (!question.options) {
      return userAnswer;
    }

    // 找到用户选择在新顺序中的索引
    const newIndex = question.options.findIndex(
      (opt) => opt.key === userAnswer,
    );

    if (newIndex === -1) {
      return userAnswer;
    }

    // 找到对应的原始索引
    const originalIndex = optionOrder[newIndex];

    // 返回原始选项key
    return question.options[originalIndex]?.key || userAnswer;
  }
}
