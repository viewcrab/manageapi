import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { ExamPaper } from './exam-paper.entity';
import { ExamPaperSection } from './exam-paper-section.entity';
import { ExamPaperQuestion } from './exam-paper-question.entity';
import { ExamRecord } from './exam-record.entity';
import { ExamAnswer } from './exam-answer.entity';
import { Question } from './question.entity';
import { QuestionService } from './question.service';
import { UserWrongQuestionService } from './user-wrong-question.service';
import {
  CreateExamPaperDto,
  UpdateExamPaperDto,
  QueryExamPaperDto,
  SubmitAnswerDto,
  GradeEssayDto,
  ExamQuestionDto,
} from './exam-paper.dto';
import { ExamStatus } from './exam-record.entity';
import { QuestionType } from './enums/question-type.enum';
import { getTimeInt } from '@app/utils';

@Injectable()
export class ExamPaperService {
  constructor(
    @InjectRepository(ExamPaper)
    private examPaperRepository: Repository<ExamPaper>,
    @InjectRepository(ExamPaperSection)
    private examPaperSectionRepository: Repository<ExamPaperSection>,
    @InjectRepository(ExamPaperQuestion)
    private examPaperQuestionRepository: Repository<ExamPaperQuestion>,
    @InjectRepository(ExamRecord)
    private examRecordRepository: Repository<ExamRecord>,
    @InjectRepository(ExamAnswer)
    private examAnswerRepository: Repository<ExamAnswer>,
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
    private questionService: QuestionService,
    private userWrongQuestionService: UserWrongQuestionService,
  ) {}

  /**
   * 创建试卷
   */
  async create(dto: CreateExamPaperDto, userId: string): Promise<ExamPaper> {
    let totalScore = 0;

    // 如果有部分，按部分计算总分
    if (dto.sections && dto.sections.length > 0) {
      totalScore = dto.sections.reduce((sum, section) => {
        return sum + section.scorePerQuestion * section.questionIds.length;
      }, 0);
    } else if (dto.questions && dto.questions.length > 0) {
      // 否则按试题计算总分
      totalScore = dto.questions.reduce((sum, q) => sum + q.score, 0);
    }

    const examPaper = this.examPaperRepository.create({
      title: dto.title,
      description: dto.description,
      totalScore,
      passScore: dto.passScore,
      timeLimit: dto.timeLimit,
      isQuestionRandom: dto.isQuestionRandom,
      createUserCode: userId,
      createTime: getTimeInt(),
      updateTime: getTimeInt(),
    });

    const saved = await this.examPaperRepository.save(examPaper);

    // 如果有部分，保存部分和试题
    if (dto.sections && dto.sections.length > 0) {
      for (const sectionDto of dto.sections) {
        const section = this.examPaperSectionRepository.create({
          paperId: saved.id,
          title: sectionDto.title,
          description: sectionDto.description,
          type: sectionDto.type,
          sort: sectionDto.sort ?? 0,
          scorePerQuestion: sectionDto.scorePerQuestion,
        });
        const savedSection =
          await this.examPaperSectionRepository.save(section);

        // 保存该部分的试题
        const paperQuestions = sectionDto.questionIds.map((questionId, index) =>
          this.examPaperQuestionRepository.create({
            paperId: saved.id,
            sectionId: savedSection.id,
            questionId,
            sort: index,
            score: sectionDto.scorePerQuestion,
          }),
        );
        await this.examPaperQuestionRepository.save(paperQuestions);
      }
    } else if (dto.questions && dto.questions.length > 0) {
      // 否则直接保存试题（不分部分）
      const paperQuestions = dto.questions.map((q, index) =>
        this.examPaperQuestionRepository.create({
          paperId: saved.id,
          questionId: q.questionId,
          sort: q.sort ?? index,
          score: q.score,
        }),
      );
      await this.examPaperQuestionRepository.save(paperQuestions);
    }

    return saved;
  }

  /**
   * 更新试卷
   */
  async update(dto: UpdateExamPaperDto, userId: string): Promise<ExamPaper> {
    const examPaper = await this.examPaperRepository.findOne({
      where: { id: dto.id },
    });

    if (!examPaper) {
      throw new NotFoundException('试卷不存在');
    }

    let totalScore = 0;

    // 如果有部分，按部分计算总分
    if (dto.sections && dto.sections.length > 0) {
      totalScore = dto.sections.reduce((sum, section) => {
        return sum + section.scorePerQuestion * section.questionIds.length;
      }, 0);
    } else if (dto.questions && dto.questions.length > 0) {
      // 否则按试题计算总分
      totalScore = dto.questions.reduce((sum, q) => sum + q.score, 0);
    }

    Object.assign(examPaper, {
      title: dto.title,
      description: dto.description,
      totalScore,
      passScore: dto.passScore,
      timeLimit: dto.timeLimit,
      isQuestionRandom: dto.isQuestionRandom,
      updateTime: getTimeInt(),
    });

    const saved = await this.examPaperRepository.save(examPaper);

    // 删除旧的关联
    await this.examPaperQuestionRepository.delete({ paperId: dto.id });
    await this.examPaperSectionRepository.delete({ paperId: dto.id });

    // 如果有部分，保存部分和试题
    if (dto.sections && dto.sections.length > 0) {
      for (const sectionDto of dto.sections) {
        const section = this.examPaperSectionRepository.create({
          paperId: saved.id,
          title: sectionDto.title,
          description: sectionDto.description,
          type: sectionDto.type,
          sort: sectionDto.sort ?? 0,
          scorePerQuestion: sectionDto.scorePerQuestion,
        });
        const savedSection =
          await this.examPaperSectionRepository.save(section);

        // 保存该部分的试题
        const paperQuestions = sectionDto.questionIds.map((questionId, index) =>
          this.examPaperQuestionRepository.create({
            paperId: saved.id,
            sectionId: savedSection.id,
            questionId,
            sort: index,
            score: sectionDto.scorePerQuestion,
          }),
        );
        await this.examPaperQuestionRepository.save(paperQuestions);
      }
    } else if (dto.questions && dto.questions.length > 0) {
      // 否则直接保存试题（不分部分）
      const paperQuestions = dto.questions.map((q, index) =>
        this.examPaperQuestionRepository.create({
          paperId: saved.id,
          questionId: q.questionId,
          sort: q.sort ?? index,
          score: q.score,
        }),
      );
      await this.examPaperQuestionRepository.save(paperQuestions);
    }

    return saved;
  }

  /**
   * 删除试卷
   */
  async delete(id: string): Promise<void> {
    const result = await this.examPaperRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('试卷不存在');
    }
  }

  /**
   * 获取试卷详情
   */
  async findById(id: string): Promise<ExamPaper> {
    const examPaper = await this.examPaperRepository.findOne({
      where: { id, enabled: 'Y' },
      relations: [
        'sections',
        'sections.questions',
        'sections.questions.question',
        'questions',
        'questions.question',
      ],
    });

    if (!examPaper) {
      throw new NotFoundException('试卷不存在');
    }

    return examPaper;
  }

  /**
   * 查询试卷列表
   */
  async findAll(dto: QueryExamPaperDto) {
    const { page = 1, pageSize = 10, keyword } = dto;

    const where: any = { enabled: 'Y' };

    if (keyword) {
      where.title = Like(`%${keyword}%`);
    }

    const [list, total] = await this.examPaperRepository.findAndCount({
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
   * 开始考试
   * @param paperId 试卷ID
   * @param userId 用户ID
   * @returns 考试记录ID和试题列表（包含随机排列的选项）
   */
  async startExam(
    paperId: string,
    userId: string,
  ): Promise<{
    recordId: string;
    questions: ExamQuestionDto[];
    timeLimit?: number;
  }> {
    const examPaper = await this.examPaperRepository.findOne({
      where: { id: paperId, enabled: 'Y' },
      relations: ['questions', 'questions.question'],
    });

    if (!examPaper) {
      throw new NotFoundException('试卷不存在');
    }

    // 检查是否已有进行中的考试
    const existingRecord = await this.examRecordRepository.findOne({
      where: {
        paperId,
        userId,
        status: ExamStatus.IN_PROGRESS,
      },
    });

    if (existingRecord) {
      // 返回已有的考试记录
      const answers = await this.examAnswerRepository.find({
        where: { recordId: existingRecord.id },
      });

      const questions = await this.buildExamQuestions(
        examPaper,
        answers,
        userId,
      );
      return {
        recordId: existingRecord.id,
        questions,
        timeLimit: examPaper.timeLimit,
      };
    }

    // 创建新的考试记录
    const record = this.examRecordRepository.create({
      paperId,
      userId,
      status: ExamStatus.IN_PROGRESS,
    });

    const savedRecord = await this.examRecordRepository.save(record);

    // 创建答题记录
    const answers = examPaper.questions.map((pq) =>
      this.examAnswerRepository.create({
        recordId: savedRecord.id,
        questionId: pq.questionId,
      }),
    );

    await this.examAnswerRepository.save(answers);

    // 构建试题列表（包含随机排列的选项）
    const questions = await this.buildExamQuestions(examPaper, answers, userId);

    return {
      recordId: savedRecord.id,
      questions,
      timeLimit: examPaper.timeLimit,
    };
  }

  /**
   * 构建考试试题列表
   */
  private async buildExamQuestions(
    examPaper: ExamPaper,
    answers: ExamAnswer[],
    userId: string,
  ): Promise<ExamQuestionDto[]> {
    // 获取所有试题
    const questions = examPaper.questions.map((pq) => ({
      ...pq,
      question: pq.question,
    }));

    // 随机排列题目顺序
    let shuffledQuestions = questions;
    if (examPaper.isQuestionRandom) {
      shuffledQuestions = this.shuffleArray(questions, userId);
    }

    // 随机排列选项
    const result: ExamQuestionDto[] = [];
    for (const pq of shuffledQuestions) {
      const answerRecord = answers.find((a) => a.questionId === pq.questionId);

      // 检查是否已经有选项顺序记录
      let optionOrder = answerRecord?.optionOrder;
      let shuffledOptions = pq.question.options;

      if (pq.question.isOptionsRandom && !optionOrder) {
        // 生成随机选项顺序
        const shuffled = this.questionService.shuffleOptions(
          [pq.question],
          userId,
        )[0];
        optionOrder = shuffled.optionOrder;
        shuffledOptions = shuffled.shuffledOptions;

        // 保存选项顺序
        if (answerRecord) {
          answerRecord.optionOrder = optionOrder;
          await this.examAnswerRepository.save(answerRecord);
        }
      }

      result.push({
        id: pq.id,
        questionId: pq.questionId,
        title: pq.question.title,
        type: pq.question.type,
        content: pq.question.content,
        options: shuffledOptions,
        score: pq.score,
        difficulty: pq.question.difficulty,
        optionOrder,
      });
    }

    return result;
  }

  /**
   * 随机排列数组
   */
  private shuffleArray<T>(array: T[], seed: string): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = this.seededRandom(i + 1, seed + i);
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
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
   * 提交考试答案
   */
  async submitExam(
    dto: SubmitAnswerDto,
    userId: string,
  ): Promise<{ totalScore: number; status: string }> {
    const record = await this.examRecordRepository.findOne({
      where: { id: dto.recordId, userId },
      relations: [
        'examPaper',
        'examPaper.questions',
        'examPaper.questions.question',
      ],
    });

    if (!record) {
      throw new NotFoundException('考试记录不存在');
    }

    if (record.status !== ExamStatus.IN_PROGRESS) {
      throw new BadRequestException('考试已结束');
    }

    let totalScore = 0;
    let hasEssay = false;

    // 处理每个答案
    for (const answerDto of dto.answers) {
      const answerRecord = await this.examAnswerRepository.findOne({
        where: { recordId: dto.recordId, questionId: answerDto.questionId },
        relations: ['question'],
      });

      if (!answerRecord) continue;

      const paperQuestion = record.examPaper.questions.find(
        (pq) => pq.questionId === answerDto.questionId,
      );

      if (!paperQuestion) continue;

      answerRecord.answer = answerDto.answer;

      // 自动判分（除问答题外）
      if (answerRecord.question.type !== QuestionType.ESSAY) {
        const isCorrect = this.checkAnswer(
          answerRecord.question,
          answerDto.answer,
          answerDto.optionOrder,
        );

        answerRecord.isCorrect = isCorrect;
        answerRecord.score = isCorrect ? paperQuestion.score : 0;
        totalScore += answerRecord.score;

        // 记录错题
        if (!isCorrect) {
          await this.userWrongQuestionService.recordWrongQuestion(
            userId,
            answerDto.questionId,
            answerRecord,
          );
        }
      } else {
        hasEssay = true;
        answerRecord.score = undefined;
        answerRecord.isCorrect = undefined;
      }

      await this.examAnswerRepository.save(answerRecord);
    }

    // 更新考试记录
    record.endTime = getTimeInt();
    record.totalScore = totalScore;
    record.status = hasEssay ? ExamStatus.GRADING : ExamStatus.COMPLETED;
    record.updateTime = getTimeInt();

    await this.examRecordRepository.save(record);

    return {
      totalScore,
      status: record.status,
    };
  }

  /**
   * 检查答案是否正确
   */
  private checkAnswer(
    question: Question,
    userAnswer: string,
    optionOrder?: number[],
  ): boolean {
    if (!question.answer || !userAnswer) return false;

    // 对于选择题，需要根据选项顺序转换答案
    if (
      (question.type === QuestionType.SINGLE ||
        question.type === QuestionType.MULTI) &&
      optionOrder &&
      question.options
    ) {
      // 多选题可能有多个答案，用逗号分隔
      if (question.type === QuestionType.MULTI) {
        const userAnswers = userAnswer
          .split(',')
          .map((a) => a.trim())
          .filter((a) => a);
        const correctAnswers = question.answer
          .split(',')
          .map((a) => a.trim())
          .filter((a) => a);

        // 将用户答案转换为原始答案
        const convertedUserAnswers = userAnswers.map((answer) =>
          this.questionService.convertUserAnswerToOriginal(
            question,
            optionOrder,
            answer,
          ),
        );

        // 排序后比较
        const sortedUser = convertedUserAnswers.sort().join(',');
        const sortedCorrect = correctAnswers.sort().join(',');

        return sortedUser === sortedCorrect;
      } else {
        // 单选题
        const originalAnswer = this.questionService.convertUserAnswerToOriginal(
          question,
          optionOrder,
          userAnswer,
        );
        return originalAnswer === question.answer;
      }
    }

    // 判断题和填空题直接比较
    return (
      userAnswer.trim().toLowerCase() === question.answer.trim().toLowerCase()
    );
  }

  /**
   * 批改问答题
   */
  async gradeEssay(dto: GradeEssayDto, graderId: string): Promise<void> {
    const answer = await this.examAnswerRepository.findOne({
      where: { id: dto.answerId },
      relations: ['examRecord', 'question'],
    });

    if (!answer) {
      throw new NotFoundException('答题记录不存在');
    }

    if (answer.question.type !== QuestionType.ESSAY) {
      throw new BadRequestException('只能批改问答题');
    }

    answer.score = dto.score;
    answer.comment = dto.comment;
    answer.graderId = graderId;
    answer.gradeTime = getTimeInt();
    answer.isCorrect = dto.score > 0;
    answer.updateTime = getTimeInt();

    await this.examAnswerRepository.save(answer);

    // 检查是否所有问答题都已批改
    const record = await this.examRecordRepository.findOne({
      where: { id: answer.recordId },
      relations: [
        'examPaper',
        'examPaper.questions',
        'examPaper.questions.question',
      ],
    });

    if (record) {
      const essayQuestions = record.examPaper.questions.filter(
        (pq) => pq.question.type === QuestionType.ESSAY,
      );

      const essayAnswers = await this.examAnswerRepository.find({
        where: { recordId: record.id },
      });

      const allGraded = essayQuestions.every((eq) =>
        essayAnswers.find(
          (ea) => ea.questionId === eq.questionId && ea.score !== null,
        ),
      );

      if (allGraded) {
        // 计算总分
        const totalScore = essayAnswers.reduce(
          (sum, ea) => sum + (ea.score || 0),
          0,
        );
        record.totalScore = totalScore;
        record.status = ExamStatus.COMPLETED;
        record.updateTime = getTimeInt();
        await this.examRecordRepository.save(record);
      }
    }
  }

  /**
   * 获取考试结果
   */
  async getExamResult(recordId: string, userId: string) {
    const record = await this.examRecordRepository.findOne({
      where: { id: recordId, userId },
      relations: [
        'examPaper',
        'examPaper.questions',
        'examPaper.questions.question',
      ],
    });

    if (!record) {
      throw new NotFoundException('考试记录不存在');
    }

    const answers = await this.examAnswerRepository.find({
      where: { recordId },
      relations: ['question'],
    });

    return {
      record,
      answers,
    };
  }

  /**
   * 获取需要批改的问答题列表
   */
  async getPendingGradingList(
    page: number = 1,
    pageSize: number = 10,
    keyword?: string,
  ) {
    const query = this.examAnswerRepository
      .createQueryBuilder('answer')
      .leftJoinAndSelect('answer.question', 'question')
      .leftJoinAndSelect('answer.examRecord', 'record')
      .leftJoinAndSelect('record.examPaper', 'paper')
      .leftJoinAndSelect('record.user', 'user')
      .where('question.type = :type', { type: QuestionType.ESSAY })
      .andWhere('record.status IN (:...statuses)', {
        statuses: [ExamStatus.GRADING, ExamStatus.SUBMITTED],
      });

    if (keyword) {
      query.andWhere(
        '(paper.title LIKE :keyword OR question.title LIKE :keyword OR user.name LIKE :keyword)',
        { keyword: `%${keyword}%` },
      );
    }

    const [list, total] = await query
      .orderBy('answer.createTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    // 格式化返回数据
    const formattedList = list.map((item) => ({
      id: item.id,
      recordId: item.recordId,
      paperTitle: item.examRecord?.examPaper?.title || '',
      userName:
        (item.examRecord as any)?.user?.name ||
        (item.examRecord as any)?.user?.userCode ||
        '',
      questionTitle: item.question?.title || '',
      answer: item.answer,
      maxScore:
        item.examRecord?.examPaper?.questions?.find(
          (q) => q.questionId === item.questionId,
        )?.score ||
        item.question?.score ||
        0,
      score: item.score,
      comment: item.comment,
    }));

    return {
      list: formattedList,
      total,
      page,
      pageSize,
    };
  }
}
