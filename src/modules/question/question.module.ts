import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuestionController } from './question.controller';
import { QuestionService } from './question.service';
import { QuestionImportService } from './question-import.service';
import { QuestionCategoryController } from './question-category.controller';
import { QuestionCategoryService } from './question-category.service';
import { ExamPaperController } from './exam-paper.controller';
import { ExamPaperService } from './exam-paper.service';
import { UserWrongQuestionController } from './user-wrong-question.controller';
import { UserWrongQuestionService } from './user-wrong-question.service';
import { ExamStatisticsController } from './exam-statistics.controller';
import { ExamStatisticsService } from './exam-statistics.service';
import { Question } from './question.entity';
import { QuestionCategory } from './question-category.entity';
import { ExamPaper } from './exam-paper.entity';
import { ExamPaperSection } from './exam-paper-section.entity';
import { ExamPaperQuestion } from './exam-paper-question.entity';
import { ExamRecord } from './exam-record.entity';
import { ExamAnswer } from './exam-answer.entity';
import { UserWrongQuestion } from './user-wrong-question.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Question,
      QuestionCategory,
      ExamPaper,
      ExamPaperSection,
      ExamPaperQuestion,
      ExamRecord,
      ExamAnswer,
      UserWrongQuestion,
    ]),
  ],
  controllers: [
    QuestionController,
    QuestionCategoryController,
    ExamPaperController,
    UserWrongQuestionController,
    ExamStatisticsController,
  ],
  providers: [
    QuestionService,
    QuestionImportService,
    QuestionCategoryService,
    ExamPaperService,
    UserWrongQuestionService,
    ExamStatisticsService,
  ],
  exports: [
    QuestionService,
    QuestionImportService,
    QuestionCategoryService,
    ExamPaperService,
    UserWrongQuestionService,
    ExamStatisticsService,
  ],
})
export class QuestionModule {}
