import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BillingCategoryService } from './billing-category.service';
import {
  CreateBillingCategoryDto,
  UpdateBillingCategoryDto,
} from './billing-category.dto';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';

/**
 * 账单分类（App 端）。
 *
 * ⚠️ 故意不加 @RequirePermission —— 微应用用户是普通账号，加了会全员 403。
 * 归属校验在 Service 里做：只能看/改自己的私有分类 + 系统公共分类。
 */
@ApiTags('账单分类')
@ApiBearerAuth()
@Controller('/api/billing-categories')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class BillingCategoryController {
  constructor(private readonly categoryService: BillingCategoryService) {}

  @Get('/tree')
  @ApiOperation({ summary: '获取分类树（系统公共 ∪ 我的私有）' })
  findTree(@CurrentUserId() userId: string) {
    return this.categoryService.findTreeForUser(userId);
  }

  @Get('/list')
  @ApiOperation({ summary: '获取分类扁平列表（系统公共 ∪ 我的私有）' })
  findList(@CurrentUserId() userId: string) {
    return this.categoryService.findListForUser(userId);
  }

  @Post('/create')
  @ApiOperation({ summary: '新建我自己的分类' })
  @ApiBody({ type: CreateBillingCategoryDto })
  create(
    @Body() dto: CreateBillingCategoryDto,
    @CurrentUserId() userId: string,
  ) {
    return this.categoryService.createForUser(dto, userId);
  }

  @Put('/update')
  @ApiOperation({ summary: '修改我自己的分类（公共分类不可改）' })
  @ApiBody({ type: UpdateBillingCategoryDto })
  update(
    @Body() dto: UpdateBillingCategoryDto,
    @CurrentUserId() userId: string,
  ) {
    return this.categoryService.updateForUser(dto, userId);
  }

  @Delete('/:id')
  @ApiOperation({ summary: '删除我自己的分类（软删除）' })
  remove(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.categoryService.removeForUser(id, userId);
  }
}
