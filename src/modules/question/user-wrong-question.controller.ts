import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UserWrongQuestionService } from './user-wrong-question.service';
import { AuthGuard } from '@nestjs/passport';

@ApiTags('错题本')
@Controller('api/wrong-questions')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class UserWrongQuestionController {
  constructor(private readonly wrongQuestionService: UserWrongQuestionService) {}

  @Get()
  @ApiOperation({ summary: '获取错题本列表' })
  async getWrongQuestions(@Request() req, @Query() query: any) {
    const data = await this.wrongQuestionService.getWrongQuestions(req.user.userId, query);
    return { code: 200, data };
  }

  @Get('statistics')
  @ApiOperation({ summary: '获取错题统计' })
  async getStatistics(@Request() req) {
    const data = await this.wrongQuestionService.getStatistics(req.user.userId);
    return { code: 200, data };
  }

  @Get('practice')
  @ApiOperation({ summary: '获取练习题目' })
  async getPracticeQuestions(
    @Request() req,
    @Query('count') count: number = 10,
    @Query('type') type?: string,
  ) {
    const data = await this.wrongQuestionService.getPracticeQuestions(
      req.user.userId,
      count,
      type,
    );
    return { code: 200, data };
  }

  @Post(':id/master')
  @ApiOperation({ summary: '标记为已掌握' })
  async markAsMastered(
    @Param('id') id: string,
    @Request() req,
    @Body('remark') remark?: string,
  ) {
    await this.wrongQuestionService.markAsMastered(id, req.user.userId, remark);
    return { code: 200, message: '标记成功' };
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除错题记录' })
  async deleteWrongQuestion(@Param('id') id: string, @Request() req) {
    await this.wrongQuestionService.deleteWrongQuestion(id, req.user.userId);
    return { code: 200, message: '删除成功' };
  }
}
