// modules/quickCode/quickCode.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  UsePipes,
  ValidationPipe,
  Query,
  Put,
  Delete,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { QuickCodeService } from './quickCode.service';
import { QuickCodeCacheService } from './quickCode.cache.service';
import {
  QuickCodeGroup,
  QuickCode,
} from '@app/modules/quickCode/quickCode.entity';
import {
  CreateQuickCodeGroupDto,
  QueryQuickCodeGroupDto,
  CreateQuickCodeDto,
} from './quickCode.dto';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';

@ApiTags('快码管理')
@Controller('/api/quickCode')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class QuickCodeController {
  constructor(
    private readonly quickCodeService: QuickCodeService,
    private readonly quickCodeCacheService: QuickCodeCacheService,
  ) {}

  // ==================== 快码组接口 ====================

  @Get('/tree')
  @ApiOperation({ summary: '获取快码树形结构' })
  async getTree() {
    return await this.quickCodeService.findTree();
  }

  @Get('/group/query')
  @ApiOperation({ summary: '分页查询快码组列表' })
  @ApiQuery({
    name: 'groupLabel',
    required: false,
    type: String,
    description: '快码组名称（模糊搜索）',
  })
  @ApiQuery({
    name: 'groupValue',
    required: false,
    type: String,
    description: '快码组编码',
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
    description: '每页数量',
    example: 10,
  })
  async getGroupList(@Query() query: QueryQuickCodeGroupDto) {
    return this.quickCodeService.findGroupList(query);
  }

  @RequirePermission('quickCode:manage')
  @Post('/group/create')
  @ApiOperation({ summary: '创建快码组' })
  @ApiBody({ type: CreateQuickCodeGroupDto })
  async groupCreate(@Body() data: CreateQuickCodeGroupDto) {
    const result = await this.quickCodeService.createGroup(
      data as QuickCodeGroup,
    );
    if (data.groupValue) {
      await this.quickCodeCacheService.clearCache(data.groupValue);
    }
    return result;
  }

  @RequirePermission('quickCode:manage')
  @Put('/group/:id')
  @ApiOperation({ summary: '更新快码组' })
  @ApiParam({ name: 'id', type: Number, description: '快码组ID' })
  @ApiBody({ type: CreateQuickCodeGroupDto })
  async groupUpdate(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: Partial<QuickCodeGroup>,
  ) {
    const oldGroup = await this.quickCodeService.findGroupById(id);
    const oldGroupValue = oldGroup.groupValue;

    const result = await this.quickCodeService.updateGroup(id, data);

    if (data.groupValue && data.groupValue !== oldGroupValue) {
      await this.quickCodeCacheService.clearCache(oldGroupValue);
      await this.quickCodeCacheService.clearCache(data.groupValue);
    } else {
      await this.quickCodeCacheService.clearCache(oldGroupValue);
    }

    return result;
  }

  @RequirePermission('quickCode:manage')
  @Delete('/group/:id')
  @ApiOperation({ summary: '删除快码组' })
  @ApiParam({ name: 'id', type: Number, description: '快码组ID' })
  async groupDelete(@Param('id', ParseIntPipe) id: number) {
    const group = await this.quickCodeService.findGroupById(id);
    const groupValue = group.groupValue;

    const result = await this.quickCodeService.deleteGroup(id);
    await this.quickCodeCacheService.clearCache(groupValue);

    return result;
  }

  // ==================== 快码接口 ====================

  @Get('/query')
  @ApiOperation({ summary: '根据快码组编码查询快码列表' })
  @ApiQuery({
    name: 'groupValue',
    required: true,
    type: String,
    description: '快码组编码',
  })
  async getQuickCodeList(@Query('groupValue') groupValue: string) {
    return await this.quickCodeCacheService.findByGroupValue(groupValue);
  }

  @RequirePermission('quickCode:manage')
  @Post('/create')
  @ApiOperation({ summary: '创建快码' })
  @ApiBody({ type: CreateQuickCodeDto })
  async create(@Body() data: CreateQuickCodeDto) {
    const result = await this.quickCodeService.create(data as QuickCode);
    if (data.groupCode) {
      await this.quickCodeCacheService.clearCache(data.groupCode);
    }
    return result;
  }

  @RequirePermission('quickCode:manage')
  @Post('/update')
  @ApiOperation({ summary: '更新快码' })
  @ApiBody({ type: CreateQuickCodeDto })
  async updateByPost(@Body() data: Partial<QuickCode> & { id: number }) {
    const oldQuickCode = await this.quickCodeService.findOne(data.id);
    const oldGroupCode = oldQuickCode.groupCode;

    const result = await this.quickCodeService.update(data);

    if (data.groupCode && data.groupCode !== oldGroupCode) {
      await this.quickCodeCacheService.clearCache(oldGroupCode);
      await this.quickCodeCacheService.clearCache(data.groupCode);
    } else {
      await this.quickCodeCacheService.clearCache(oldGroupCode);
    }

    return result;
  }

  @RequirePermission('quickCode:manage')
  @Delete('/:id')
  @ApiOperation({ summary: '删除快码' })
  @ApiParam({ name: 'id', type: Number, description: '快码ID' })
  async delete(@Param('id', ParseIntPipe) id: number) {
    const quickCode = await this.quickCodeService.findOne(id);
    const groupCode = quickCode.groupCode;

    const result = await this.quickCodeService.deleteQuickCode(id);
    await this.quickCodeCacheService.clearCache(groupCode);

    return result;
  }
}
