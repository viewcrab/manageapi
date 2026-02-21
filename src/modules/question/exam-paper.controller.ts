import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ExamPaperService } from './exam-paper.service';
import {
  CreateExamPaperDto,
  UpdateExamPaperDto,
  QueryExamPaperDto,
  SubmitAnswerDto,
  GradeEssayDto,
} from './exam-paper.dto';

@ApiTags('试卷管理')
@Controller('api/exam-papers')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class ExamPaperController {
  constructor(private readonly examPaperService: ExamPaperService) {}

  @Post()
  @ApiOperation({ summary: '创建试卷' })
  async create(@Body() dto: CreateExamPaperDto, @Request() req) {
    const data = await this.examPaperService.create(dto, req.user.userId);
    return { code: 200, data };
  }

  @Put(':id')
  @ApiOperation({ summary: '更新试卷' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateExamPaperDto,
    @Request() req,
  ) {
    dto.id = id;
    const data = await this.examPaperService.update(dto, req.user.userId);
    return { code: 200, data };
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除试卷' })
  async delete(@Param('id') id: string) {
    await this.examPaperService.delete(id);
    return { code: 200, message: '删除成功' };
  }

  @Get(':id')
  @ApiOperation({ summary: '获取试卷详情' })
  async findById(@Param('id') id: string) {
    const data = await this.examPaperService.findById(id);
    return { code: 200, data };
  }

  @Get()
  @ApiOperation({ summary: '查询试卷列表' })
  async findAll(@Query() dto: QueryExamPaperDto) {
    const data = await this.examPaperService.findAll(dto);
    return { code: 200, data };
  }

  @Post(':id/start')
  @ApiOperation({ summary: '开始考试' })
  async startExam(@Param('id') id: string, @Request() req) {
    const data = await this.examPaperService.startExam(id, req.user.userId);
    return { code: 200, data };
  }

  @Post('submit')
  @ApiOperation({ summary: '提交考试答案' })
  async submitExam(@Body() dto: SubmitAnswerDto, @Request() req) {
    const data = await this.examPaperService.submitExam(dto, req.user.userId);
    return { code: 200, data };
  }

  @Post('grade')
  @ApiOperation({ summary: '批改问答题' })
  async gradeEssay(@Body() dto: GradeEssayDto, @Request() req) {
    await this.examPaperService.gradeEssay(dto, req.user.userId);
    return { code: 200, message: '批改成功' };
  }

  @Get('records/:id/result')
  @ApiOperation({ summary: '获取考试结果' })
  async getExamResult(@Param('id') id: string, @Request() req) {
    const data = await this.examPaperService.getExamResult(id, req.user.userId);
    return { code: 200, data };
  }

  @Get('grading/pending')
  @ApiOperation({ summary: '获取待批改的问答题列表' })
  async getPendingGradingList(
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 10,
    @Query('keyword') keyword?: string,
  ) {
    const data = await this.examPaperService.getPendingGradingList(
      page,
      pageSize,
      keyword,
    );
    return { code: 200, data };
  }
}
