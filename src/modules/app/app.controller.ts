import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AppService } from './app.service';
import {
  CreateAppDto,
  UpdateAppDto,
  QueryAppDto,
  CreateAppVersionDto,
  UpdateAppVersionDto,
  QueryAppVersionDto,
} from './app.dto';

@ApiTags('应用管理')
@ApiBearerAuth()
@Controller('/api/app')
export class AppController {
  constructor(private readonly appService: AppService) {}

  // ==================== 应用基础信息 ====================

  @Post('/create')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '创建应用' })
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async create(@Body() dto: CreateAppDto) {
    return this.appService.create(dto);
  }

  @Post('/update')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '更新应用' })
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async update(@Body() dto: UpdateAppDto) {
    return this.appService.update(dto);
  }

  @Delete('/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '删除应用（软删除）' })
  async remove(@Param('id') id: string) {
    return this.appService.remove(id);
  }

  @Get('/query')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '分页查询应用列表' })
  async findAll(@Query() query: QueryAppDto) {
    return this.appService.findAll(query);
  }

  @Get('/detail/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '应用详情（含最新版本）' })
  async findOne(@Param('id') id: string) {
    return this.appService.findOne(id);
  }

  // ==================== 版本记录 ====================

  @Post('/version/create')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '发布新版本' })
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async createVersion(@Body() dto: CreateAppVersionDto) {
    return this.appService.createVersion(dto);
  }

  @Post('/version/update')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '更新版本' })
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async updateVersion(@Body() dto: UpdateAppVersionDto) {
    return this.appService.updateVersion(dto);
  }

  @Delete('/version/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '删除版本（软删除）' })
  async removeVersion(@Param('id') id: string) {
    return this.appService.removeVersion(id);
  }

  @Get('/version/query')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '分页查询某应用版本列表' })
  async findVersions(@Query() query: QueryAppVersionDto) {
    return this.appService.findVersions(query);
  }

  @Get('/version/detail/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: '版本详情' })
  async findVersionDetail(@Param('id') id: string) {
    return this.appService.findVersionDetail(id);
  }
}
