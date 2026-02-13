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
  Res,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import type { Response } from 'express';
import { QuestionService } from './question.service';
import { QuestionImportService } from './question-import.service';
import { CreateQuestionDto, UpdateQuestionDto, QueryQuestionDto } from './question.dto';
import { AuthGuard } from '@nestjs/passport';
@ApiTags('试题管理')
@UseGuards(AuthGuard('jwt'))
@Controller('api/questions')
@ApiBearerAuth()
export class QuestionController {
  constructor(
    private readonly questionService: QuestionService,
    private readonly questionImportService: QuestionImportService,
  ) {}

  @Post()
  @ApiOperation({ summary: '创建试题' })
  async create(@Body() dto: CreateQuestionDto, @Request() req) {
    const data = await this.questionService.create(dto, req.user.userId);
    return { code: 200, data };
  }

  @Put('/update/:id')
  @ApiOperation({ summary: '更新试题' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateQuestionDto,
    @Request() req,
  ) {
    dto.id = id;
    const data = await this.questionService.update(dto, req.user.userId);
    return { code: 200, data };
  }

  @Delete('/delete/:id')
  @ApiOperation({ summary: '删除试题' })
  async delete(@Param('id') id: string) {
    await this.questionService.delete(id);
    return { code: 200, message: '删除成功' };
  }

  @Post('/batch-delete')
  @ApiOperation({ summary: '批量删除试题' })
  async batchDelete(@Body() body: { ids: string[] }) {
    await this.questionService.batchDelete(body.ids);
    return { code: 200, message: '删除成功' };
  }

  @Get('/detail/:id')
  @ApiOperation({ summary: '获取试题详情' })
  async findById(@Param('id') id: string) {
    const data = await this.questionService.findById(id);
    return { code: 200, data };
  }

  @Get('/query')
  @ApiOperation({ summary: '查询试题列表' })
  async findAll(@Query() dto: QueryQuestionDto) {
    return await this.questionService.findAll(dto);
  }

  @Post('/import')
  @ApiOperation({ summary: '批量导入试题' })
  async importQuestions(@Body() data: any[], @Request() req) {
    const result = await this.questionImportService.importQuestions(data, req.user.userId);
    return { code: 200, data: result };
  }

  @Post('/export')
  @ApiOperation({ summary: '导出试题为JSON' })
  async exportQuestions(@Body() body: { ids?: string[] }) {
    const data = await this.questionImportService.exportQuestions(body?.ids);
    return { code: 200, data };
  }

  @Post('/export/csv')
  @ApiOperation({ summary: '导出试题为CSV' })
  async exportQuestionsToCSV(@Body() body: { ids?: string[] }, @Res() res: any) {
    const csvContent = await this.questionImportService.exportQuestionsToCSV(body?.ids);
    
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=questions.csv');
    // 添加 BOM 以支持中文
    res.send('\uFEFF' + csvContent);
  }
}
