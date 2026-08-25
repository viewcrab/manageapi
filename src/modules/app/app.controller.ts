import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { AppService } from './app.service';
import {
  CreateAppDto,
  UpdateAppDto,
  QueryAppDto,
  CreateAppVersionDto,
  UpdateAppVersionDto,
  QueryAppVersionDto,
} from './app.dto';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';

@ApiTags('应用管理')
@ApiBearerAuth()
@Controller('/api/app')
export class AppController {
  constructor(private readonly appService: AppService) {}

  // ==================== 应用基础信息 ====================

  @RequirePermission('app:manage')
  @Post('/create')
  @ApiOperation({ summary: '创建应用' })
  @ApiBody({ type: CreateAppDto, description: '应用基础信息' })
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async create(@Body() dto: CreateAppDto) {
    return this.appService.create(dto);
  }

  @RequirePermission('app:manage')
  @Post('/update')
  @ApiOperation({ summary: '更新应用' })
  @ApiBody({ type: UpdateAppDto, description: '需要更新的应用字段' })
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async update(@Body() dto: UpdateAppDto) {
    return this.appService.update(dto);
  }

  @RequirePermission('app:manage')
  @Delete('/:id')
  @ApiOperation({ summary: '删除应用（软删除）' })
  @ApiParam({ name: 'id', type: String, description: '应用ID' })
  async remove(@Param('id') id: string) {
    return this.appService.remove(id);
  }

  @Get('/query')
  @ApiOperation({ summary: '分页查询应用列表（公开，供 App 端拉取）' })
  @ApiQuery({
    name: 'appName',
    required: false,
    type: String,
    description: '应用名称（模糊匹配）',
  })
  @ApiQuery({
    name: 'appCode',
    required: false,
    type: String,
    description: '应用编码',
  })
  @ApiQuery({
    name: 'appType',
    required: false,
    type: String,
    description: '应用类型（快码 value）',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: '页码',
    example: 1,
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: '每页条数',
    example: 10,
  })
  async findAll(@Query() query: QueryAppDto) {
    return this.appService.findAll(query);
  }

  @Get('/detail/:id')
  @ApiOperation({ summary: '应用详情（含最新版本，公开，供 App 端拉取）' })
  @ApiParam({ name: 'id', type: String, description: '应用ID' })
  async findOne(@Param('id') id: string) {
    return this.appService.findOne(id);
  }

  // ==================== 版本记录 ====================

  @RequirePermission('app:manage')
  @Post('/version/create')
  @ApiOperation({ summary: '发布新版本' })
  @ApiBody({ type: CreateAppVersionDto, description: '新版本信息' })
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async createVersion(@Body() dto: CreateAppVersionDto) {
    return this.appService.createVersion(dto);
  }

  @RequirePermission('app:manage')
  @Post('/version/update')
  @ApiOperation({ summary: '更新版本' })
  @ApiBody({ type: UpdateAppVersionDto, description: '需要更新的版本字段' })
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async updateVersion(@Body() dto: UpdateAppVersionDto) {
    return this.appService.updateVersion(dto);
  }

  @RequirePermission('app:manage')
  @Delete('/version/:id')
  @ApiOperation({ summary: '删除版本（软删除）' })
  @ApiParam({ name: 'id', type: String, description: '版本ID' })
  async removeVersion(@Param('id') id: string) {
    return this.appService.removeVersion(id);
  }

  @Get('/version/query')
  @ApiOperation({ summary: '分页查询某应用版本列表' })
  @ApiQuery({
    name: 'appId',
    required: true,
    type: String,
    description: '应用ID',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: '页码',
    example: 1,
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: '每页条数',
    example: 10,
  })
  async findVersions(@Query() query: QueryAppVersionDto) {
    return this.appService.findVersions(query);
  }

  @Get('/version/detail/:id')
  @ApiOperation({ summary: '版本详情' })
  @ApiParam({ name: 'id', type: String, description: '版本ID' })
  async findVersionDetail(@Param('id') id: string) {
    return this.appService.findVersionDetail(id);
  }
}
