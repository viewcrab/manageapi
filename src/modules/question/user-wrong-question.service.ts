import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserWrongQuestion } from './user-wrong-question.entity';
import { Question } from './question.entity';
import { ExamAnswer } from './exam-answer.entity';
import { getTimeInt } from '@app/utils';

@Injectable()
export class UserWrongQuestionService {
  constructor(
    @InjectRepository(UserWrongQuestion)
    private wrongQuestionRepository: Repository<UserWrongQuestion>,
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
  ) {}

  /**
   * 记录错题
   * @param userId 用户ID
   * @param questionId 试题ID
   * @param answer 答题记录
   */
  async recordWrongQuestion(
    userId: string,
    questionId: string,
    answer: ExamAnswer,
  ): Promise<void> {
    // 查找是否已存在该错题
    let wrongQuestion = await this.wrongQuestionRepository.findOne({
      where: { userId, questionId },
    });

    if (wrongQuestion) {
      // 更新错误次数和时间
      wrongQuestion.wrongCount++;
      wrongQuestion.lastWrongTime = getTimeInt();
      wrongQuestion.userAnswer = answer.answer;
      wrongQuestion.recordId = answer.recordId;
      wrongQuestion.isMastered = false;
      wrongQuestion.masteredTime = undefined;
      wrongQuestion.updateTime = getTimeInt();
    } else {
      // 创建新的错题记录
      wrongQuestion = new UserWrongQuestion();
      wrongQuestion.userId = userId;
      wrongQuestion.questionId = questionId;
      wrongQuestion.recordId = answer.recordId;
      wrongQuestion.userAnswer = answer.answer;
      wrongQuestion.correctAnswer = answer.question?.answer;
      wrongQuestion.wrongCount = 1;
      wrongQuestion.lastWrongTime = getTimeInt();
      wrongQuestion.isMastered = false;
      wrongQuestion.createTime = getTimeInt();
      wrongQuestion.updateTime = getTimeInt();
    }

    await this.wrongQuestionRepository.save(wrongQuestion);
  }

  /**
   * 获取用户的错题本列表
   * @param userId 用户ID
   * @param query 查询条件
   */
  async getWrongQuestions(
    userId: string,
    query: {
      page?: number;
      pageSize?: number;
      isMastered?: boolean;
      type?: string;
    },
  ) {
    const { page = 1, pageSize = 10, isMastered, type } = query;

    const qb = this.wrongQuestionRepository
      .createQueryBuilder('wq')
      .leftJoinAndSelect('wq.question', 'question')
      .where('wq.userId = :userId', { userId });

    if (isMastered !== undefined) {
      qb.andWhere('wq.isMastered = :isMastered', { isMastered });
    }

    if (type) {
      qb.andWhere('question.type = :type', { type });
    }

    qb.orderBy('wq.lastWrongTime', 'DESC');

    const [list, total] = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return {
      list,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 标记错题为已掌握
   * @param id 错题记录ID
   * @param userId 用户ID
   * @param remark 备注
   */
  async markAsMastered(
    id: string,
    userId: string,
    remark?: string,
  ): Promise<void> {
    const wrongQuestion = await this.wrongQuestionRepository.findOne({
      where: { id, userId },
    });

    if (!wrongQuestion) {
      throw new Error('错题记录不存在');
    }

    wrongQuestion.isMastered = true;
    wrongQuestion.masteredTime = getTimeInt();
    if (remark) {
      wrongQuestion.remark = remark;
    }
    wrongQuestion.updateTime = getTimeInt();

    await this.wrongQuestionRepository.save(wrongQuestion);
  }

  /**
   * 删除错题记录
   * @param id 错题记录ID
   * @param userId 用户ID
   */
  async deleteWrongQuestion(id: string, userId: string): Promise<void> {
    await this.wrongQuestionRepository.delete({ id, userId });
  }

  /**
   * 获取错题统计
   * @param userId 用户ID
   */
  async getStatistics(userId: string) {
    // 总错题数
    const totalCount = await this.wrongQuestionRepository.count({
      where: { userId },
    });

    // 未掌握错题数
    const unmasteredCount = await this.wrongQuestionRepository.count({
      where: { userId, isMastered: false },
    });

    // 已掌握错题数
    const masteredCount = await this.wrongQuestionRepository.count({
      where: { userId, isMastered: true },
    });

    // 按题型统计
    const typeStats = await this.wrongQuestionRepository
      .createQueryBuilder('wq')
      .leftJoin('wq.question', 'question')
      .select('question.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .where('wq.userId = :userId', { userId })
      .andWhere('wq.isMastered = :isMastered', { isMastered: false })
      .groupBy('question.type')
      .getRawMany();

    return {
      totalCount,
      unmasteredCount,
      masteredCount,
      typeStats,
    };
  }

  /**
   * 练习错题
   * @param userId 用户ID
   * @param count 题目数量
   * @param type 题型筛选
   */
  async getPracticeQuestions(
    userId: string,
    count: number = 10,
    type?: string,
  ) {
    const qb = this.wrongQuestionRepository
      .createQueryBuilder('wq')
      .leftJoinAndSelect('wq.question', 'question')
      .where('wq.userId = :userId', { userId })
      .andWhere('wq.isMastered = :isMastered', { isMastered: false })
      .orderBy('wq.wrongCount', 'DESC')
      .addOrderBy('wq.lastWrongTime', 'DESC')
      .take(count);

    if (type) {
      qb.andWhere('question.type = :type', { type });
    }

    const wrongQuestions = await qb.getMany();

    return wrongQuestions.map((wq) => ({
      wrongQuestionId: wq.id,
      question: wq.question,
      wrongCount: wq.wrongCount,
      lastWrongTime: wq.lastWrongTime,
      userAnswer: wq.userAnswer,
    }));
  }
}
