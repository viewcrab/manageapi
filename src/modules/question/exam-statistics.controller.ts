import {
  Controller,
  Get,
  Query,
  Param,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ExamStatisticsService } from './exam-statistics.service';

@ApiTags('考试统计')
@Controller('api/exam-statistics')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class ExamStatisticsController {
  constructor(private readonly statisticsService: ExamStatisticsService) {}

  @Get('global')
  @ApiOperation({ summary: '获取全局统计' })
  async getGlobalStatistics() {
    const data = await this.statisticsService.getGlobalStatistics();
    return { code: 200, data };
  }

  @Get('trend')
  @ApiOperation({ summary: '获取考试趋势' })
  async getExamTrend(@Query('days') days: number = 7) {
    const data = await this.statisticsService.getExamTrend(days);
    return { code: 200, data };
  }

  @Get('papers/:id')
  @ApiOperation({ summary: '获取试卷统计' })
  async getPaperStatistics(@Param('id') id: string) {
    const data = await this.statisticsService.getPaperStatistics(id);
    return { code: 200, data };
  }

  @Get('papers/:id/questions')
  @ApiOperation({ summary: '获取试卷题目统计' })
  async getQuestionStatistics(@Param('id') id: string) {
    const data = await this.statisticsService.getQuestionStatistics(id);
    return { code: 200, data };
  }

  @Get('my-history')
  @ApiOperation({ summary: '获取我的考试历史' })
  async getUserExamHistory(
    @Request() req,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 10,
  ) {
    const data = await this.statisticsService.getUserExamHistory(
      req.user.userId,
      {
        page,
        pageSize,
      },
    );
    return { code: 200, data };
  }
}
