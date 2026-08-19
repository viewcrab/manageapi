// modules/quickCode/quickCode.controller.ts
import {
  Controller,
  Get,
  UseGuards,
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
import { QuickCodeService } from './quickCode.service';
import { QuickCodeCacheService } from './quickCode.cache.service';
import { AuthGuard } from '@nestjs/passport';
import {
  QuickCodeGroup,
  QuickCode,
} from '@app/modules/quickCode/quickCode.entity';
import {
  CreateQuickCodeGroupDto,
  QueryQuickCodeGroupDto,
  CreateQuickCodeDto,
} from './quickCode.dto';

@Controller('/api/quickCode')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class QuickCodeController {
  constructor(
    private readonly quickCodeService: QuickCodeService,
    private readonly quickCodeCacheService: QuickCodeCacheService,
  ) {}

  // ==================== 快码组接口 ====================

  @UseGuards(AuthGuard('jwt'))
  @Get('/tree')
  async getTree() {
    return {
      code: 0,
      data: await this.quickCodeService.findTree(),
      msg: '成功',
      timestamp: new Date().getTime(),
    };
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('/group/query')
  async getGroupList(@Query() query: QueryQuickCodeGroupDto) {
    return this.quickCodeService.findGroupList(query);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('/group/create')
  async groupCreate(@Body() data: CreateQuickCodeGroupDto) {
    const result = await this.quickCodeService.createGroup(data as QuickCodeGroup);
    if (data.groupValue) {
      await this.quickCodeCacheService.clearCache(data.groupValue);
    }
    return result;
  }

  @UseGuards(AuthGuard('jwt'))
  @Put('/group/:id')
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

  @UseGuards(AuthGuard('jwt'))
  @Delete('/group/:id')
  async groupDelete(@Param('id', ParseIntPipe) id: number) {
    const group = await this.quickCodeService.findGroupById(id);
    const groupValue = group.groupValue;

    const result = await this.quickCodeService.deleteGroup(id);
    await this.quickCodeCacheService.clearCache(groupValue);

    return result;
  }

  // ==================== 快码接口 ====================

  @UseGuards(AuthGuard('jwt'))
  @Get('/query')
  async getQuickCodeList(@Query('groupValue') groupValue: string) {
    return await this.quickCodeCacheService.findByGroupValue(groupValue);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('/create')
  async create(@Body() data: CreateQuickCodeDto) {
    const result = await this.quickCodeService.create(data as QuickCode);
    if (data.groupCode) {
      await this.quickCodeCacheService.clearCache(data.groupCode);
    }
    return result;
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('/update')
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

  @UseGuards(AuthGuard('jwt'))
  @Delete('/:id')
  async delete(@Param('id', ParseIntPipe) id: number) {
    const quickCode = await this.quickCodeService.findOne(id);
    const groupCode = quickCode.groupCode;

    const result = await this.quickCodeService.deleteQuickCode(id);
    await this.quickCodeCacheService.clearCache(groupCode);

    return result;
  }
}