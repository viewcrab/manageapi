// modules/billing/billing.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UsePipes,
  ValidationPipe,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { BillingService } from './billing.service';
import type { PlatformSummary } from './billing.service';
import {
  CreateBillingDto,
  QueryBillingDto,
  UpdateBillingDto,
  BillingSummaryDto,
  CreateInputDto,
} from './billing.dto';
import { Billing } from './billing.entity';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';

@ApiTags('账单管理')
@ApiBearerAuth()
@Controller('/api/billings')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @RequirePermission('billing:create')
  @Post('/create')
  @ApiOperation({ summary: '创建新账单' })
  @ApiBody({ type: CreateBillingDto })
  @ApiResponse({ status: 201, description: '账单创建成功', type: Billing })
  @ApiResponse({ status: 400, description: '请求参数错误' })
  create(@Body() dto: CreateBillingDto, @CurrentUserId() userId: string) {
    return this.billingService.create(dto, userId);
  }

  @RequirePermission('billing:create')
  @Post('/create/input')
  @ApiOperation({ summary: '创建收入' })
  @ApiBody({ type: CreateInputDto })
  @ApiResponse({ status: 201, description: '账单创建成功', type: Billing })
  @ApiResponse({ status: 400, description: '请求参数错误' })
  createInput(@Body() dto: CreateInputDto, @CurrentUserId() userId: string) {
    return this.billingService.create(dto, userId);
  }

  @RequirePermission('billing:update')
  @Put('/update')
  @ApiOperation({ summary: '更新账单' })
  @ApiBody({ type: UpdateBillingDto })
  update(@Body() dto: UpdateBillingDto, @CurrentUserId() userId: string) {
    // ⚠️ 这里曾把 platform / billingType 强行置 ''，导致任何省略字段的客户端
    // 一保存就把存储值抹掉（校验管道 whitelist: true 下，未传的字段本就不在 dto 里，
    // Object.assign 会自然保留原值——那才是「不改就保留」的正确语义）
    return this.billingService.update(dto, userId);
  }

  @RequirePermission('billing:delete')
  @Delete('/:id')
  @ApiOperation({ summary: '删除账单（软删除）' })
  @ApiParam({ name: 'id', type: String, description: '账单ID（UUID）' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUserId() userId: string,
  ) {
    return this.billingService.softRemove(id, userId);
  }

  @Post('/query')
  @ApiOperation({ summary: '分页查询账单' })
  @ApiBody({ type: QueryBillingDto })
  @ApiResponse({
    status: 200,
    description: '查询成功',
    schema: {
      properties: {
        data: {
          type: 'array',
          items: { $ref: '#/components/schemas/Billing' },
        },
        total: { type: 'number' },
        page: { type: 'number' },
        pageSize: { type: 'number' },
      },
    },
  })
  findUser(@Body() dto: QueryBillingDto, @CurrentUserId() userId: string) {
    /* 把登录态作为**独立参数**传下去，而不是写进 dto.userId：
       findAll 里要区分「请求体里带来的 userId」和「登录态」，前者不可信。
       口径（个人 / 家庭）也在 service 里定，controller 不再替它做决定。 */
    return this.billingService.findAll(dto, userId);
  }

  @Get('/summary/platform')
  @ApiOperation({ summary: '按平台汇总账单金额' })
  @ApiQuery({
    name: 'userId',
    required: false,
    type: String,
    description: '用户ID（不传则取当前登录用户）',
  })
  @ApiQuery({
    name: 'type',
    required: true,
    type: String,
    description:
      '汇总类型：platform / billingType（旧）/ billingCategoryId（新）',
    example: 'platform',
  })
  @ApiQuery({
    name: 'startTime',
    required: false,
    type: String,
    description: '开始时间（包含）时间戳(秒)',
  })
  @ApiQuery({
    name: 'endTime',
    required: false,
    type: String,
    description: '结束时间（包含）时间戳(秒)',
  })
  @ApiResponse({
    status: 200,
    description: '汇总成功',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          platform: { type: 'string', example: '京东' },
          totalValue: { type: 'number', example: 256.8 },
        },
      },
    },
  })
  async getSummaryByPlatform(
    @Query() query: BillingSummaryDto,
    @CurrentUserId() userId: string,
  ): Promise<PlatformSummary[]> {
    if (!query.userId) {
      query.userId = userId;
    }
    return this.billingService.getSummaryByPlatform(query);
  }
}
