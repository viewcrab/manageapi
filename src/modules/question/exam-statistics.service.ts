import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExamRecord } from './exam-record.entity';
import { ExamAnswer } from './exam-answer.entity';
import { ExamPaper } from './exam-paper.entity';
import { Question } from './question.entity';
import { ExamStatus } from './exam-record.entity';
import { QuestionType } from './enums/question-type.enum';

@Injectable()
export class ExamStatisticsService {
  constructor(
    @InjectRepository(ExamRecord)
    private examRecordRepository: Repository<ExamRecord>,
    @InjectRepository(ExamAnswer)
    private examAnswerRepository: Repository<ExamAnswer>,
    @InjectRepository(ExamPaper)
    private examPaperRepository: Repository<ExamPaper>,
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
  ) {}

  /**
   * 获取试卷统计
   */
  async getPaperStatistics(paperId: string) {
    // 考试次数
    const totalExams = await this.examRecordRepository.count({
      where: { paperId },
    });

    // 已完成考试次数
    const completedExams = await this.examRecordRepository.count({
      where: { paperId, status: ExamStatus.COMPLETED },
    });

    // 平均分
    const avgScoreResult = await this.examRecordRepository
      .createQueryBuilder('record')
      .select('AVG(record.totalScore)', 'avg')
      .where('record.paperId = :paperId', { paperId })
      .andWhere('record.status = :status', { status: ExamStatus.COMPLETED })
      .getRawOne();

    // 最高分
    const maxScoreResult = await this.examRecordRepository
      .createQueryBuilder('record')
      .select('MAX(record.totalScore)', 'max')
      .where('record.paperId = :paperId', { paperId })
      .andWhere('record.status = :status', { status: ExamStatus.COMPLETED })
      .getRawOne();

    // 最低分
    const minScoreResult = await this.examRecordRepository
      .createQueryBuilder('record')
      .select('MIN(record.totalScore)', 'min')
      .where('record.paperId = :paperId', { paperId })
      .andWhere('record.status = :status', { status: ExamStatus.COMPLETED })
      .getRawOne();

    // 及格率
    const paper = await this.examPaperRepository.findOne({
      where: { id: paperId },
    });
    const passScore = paper?.passScore || 60;

    const passCount = await this.examRecordRepository
      .createQueryBuilder('record')
      .where('record.paperId = :paperId', { paperId })
      .andWhere('record.status = :status', { status: ExamStatus.COMPLETED })
      .andWhere('record.totalScore >= :passScore', { passScore })
      .getCount();

    const passRate =
      completedExams > 0 ? (passCount / completedExams) * 100 : 0;

    return {
      totalExams,
      completedExams,
      averageScore: avgScoreResult?.avg
        ? parseFloat(avgScoreResult.avg).toFixed(2)
        : 0,
      maxScore: maxScoreResult?.max || 0,
      minScore: minScoreResult?.min || 0,
      passRate: passRate.toFixed(2),
      passCount,
    };
  }

  /**
   * 获取题目正确率统计
   */
  async getQuestionStatistics(paperId: string) {
    const answers = await this.examAnswerRepository
      .createQueryBuilder('answer')
      .leftJoin('answer.examRecord', 'record')
      .leftJoinAndSelect('answer.question', 'question')
      .where('record.paperId = :paperId', { paperId })
      .andWhere('record.status = :status', { status: ExamStatus.COMPLETED })
      .getMany();

    // 按题目分组统计
    const questionStats: Record<
      string,
      {
        questionId: string;
        title: string;
        type: string;
        total: number;
        correct: number;
        wrong: number;
      }
    > = {};

    for (const answer of answers) {
      const qid = answer.questionId;
      if (!questionStats[qid]) {
        questionStats[qid] = {
          questionId: qid,
          title: answer.question?.title || '',
          type: answer.question?.type || '',
          total: 0,
          correct: 0,
          wrong: 0,
        };
      }

      questionStats[qid].total++;
      if (answer.isCorrect) {
        questionStats[qid].correct++;
      } else {
        questionStats[qid].wrong++;
      }
    }

    // 计算正确率并排序
    return Object.values(questionStats)
      .map((stat) => ({
        ...stat,
        correctRate:
          stat.total > 0 ? ((stat.correct / stat.total) * 100).toFixed(2) : '0',
      }))
      .sort(
        (a, b) =>
          parseFloat(String(a.correctRate)) - parseFloat(String(b.correctRate)),
      );
  }

  /**
   * 获取用户考试历史
   */
  async getUserExamHistory(
    userId: string,
    query: { page?: number; pageSize?: number },
  ) {
    const { page = 1, pageSize = 10 } = query;

    const [records, total] = await this.examRecordRepository.findAndCount({
      where: { userId },
      relations: ['examPaper'],
      order: { createTime: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      list: records,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 获取全局统计
   */
  async getGlobalStatistics() {
    // 总试卷数
    const totalPapers = await this.examPaperRepository.count();

    // 总试题数
    const totalQuestions = await this.questionRepository.count();

    // 总考试次数
    const totalExams = await this.examRecordRepository.count();

    // 已完成考试次数
    const completedExams = await this.examRecordRepository.count({
      where: { status: ExamStatus.COMPLETED },
    });

    // 按题型统计试题数量
    const questionTypeStats = await this.questionRepository
      .createQueryBuilder('question')
      .select('question.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .where('question.enabled = :enabled', { enabled: 'Y' })
      .groupBy('question.type')
      .getRawMany();

    // 按难度统计试题数量
    const difficultyStats = await this.questionRepository
      .createQueryBuilder('question')
      .select('question.difficulty', 'difficulty')
      .addSelect('COUNT(*)', 'count')
      .where('question.enabled = :enabled', { enabled: 'Y' })
      .groupBy('question.difficulty')
      .getRawMany();

    return {
      totalPapers,
      totalQuestions,
      totalExams,
      completedExams,
      questionTypeStats,
      difficultyStats,
    };
  }

  /**
   * 获取考试趋势（最近7天）
   */
  async getExamTrend(days: number = 7) {
    const results: Array<{ date: string; total: number; completed: number }> =
      [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      date.setHours(23, 59, 59, 999);

      const count = await this.examRecordRepository.count({
        where: {
          createTime: Math.floor(date.getTime() / 1000) as any,
        },
      });

      const completedCount = await this.examRecordRepository.count({
        where: {
          status: ExamStatus.COMPLETED,
          createTime: Math.floor(date.getTime() / 1000) as any,
        },
      });

      results.push({
        date: date.toISOString().split('T')[0],
        total: count,
        completed: completedCount,
      });
    }

    return results;
  }
}
