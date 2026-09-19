import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';
import { BillingCategoryService } from './billing-category.service';
import {
  CreateBillingCategoryDto,
  QueryBillingCategoryDto,
  UpdateBillingCategoryDto,
} from './billing-category.dto';

/**
 * 账单分类（后台管理端）。
 * 需要登录 + 权限码（全局守卫校验，ADMIN 角色放行）。
 * 与 App 端不同，这里可管全部：公共分类 + 任意用户的私有分类。
 *
 * ⚠️ 权限码按动作分开，且 `manage` 与动作码并列 —— `@RequirePermission` 是「任一命中」，
 * 所以 manage 相当于全权。这样接口校验的码与前端 ListTable operation 的 permission 完全一致，
 * 不会出现「按钮显示了但接口 403」。若把 manage 放类级别，create/update/delete 就只剩
 * 控制按钮显隐的作用、与接口脱节，「只读+可编辑」这类角色也表达不出来。
 */
@ApiTags('账单分类-管理端')
@ApiBearerAuth()
@Controller('/api/billing-categories/admin')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class BillingCategoryAdminController {
  constructor(private readonly categoryService: BillingCategoryService) {}

  @Get('/list')
  @ApiOperation({ summary: '分类列表（扁平，含归属/创建人/账单数，不分页）' })
  @RequirePermission('billing:category:manage')
  list(@Query() query: QueryBillingCategoryDto) {
    return this.categoryService.findAdminList(query);
  }

  @Post('/create')
  @ApiOperation({ summary: '新建分类（后台只建系统公共分类）' })
  @RequirePermission('billing:category:manage', 'billing:category:create')
  @ApiBody({ type: CreateBillingCategoryDto })
  create(@Body() dto: CreateBillingCategoryDto) {
    return this.categoryService.createForAdmin(dto);
  }

  @Put('/update')
  @ApiOperation({ summary: '修改分类（公共 + 任意用户私有）' })
  @RequirePermission('billing:category:manage', 'billing:category:update')
  @ApiBody({ type: UpdateBillingCategoryDto })
  update(@Body() dto: UpdateBillingCategoryDto) {
    return this.categoryService.updateForAdmin(dto);
  }

  @Delete('/:id')
  @ApiOperation({ summary: '删除分类（软删除）' })
  @RequirePermission('billing:category:manage', 'billing:category:delete')
  remove(@Param('id') id: string) {
    return this.categoryService.removeForAdmin(id);
  }
}
