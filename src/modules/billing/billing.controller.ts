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
  UseGuards,
  UsePipes,
  ValidationPipe,
  Req,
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
  create(@Body() dto: CreateBillingDto, @Req() req: AnyObject) {
    const userId = (req.user as AnyObject).id as string;
    return this.billingService.create(dto, userId);
  }

  @RequirePermission('billing:create')
  @Post('/create/input')
  @ApiOperation({ summary: '创建收入' })
  @ApiBody({ type: CreateInputDto })
  @ApiResponse({ status: 201, description: '账单创建成功', type: Billing })
  @ApiResponse({ status: 400, description: '请求参数错误' })
  createInput(@Body() dto: CreateInputDto, @Req() req: AnyObject) {
    const userId = (req.user as AnyObject).id as string;
    return this.billingService.create(dto, userId);
  }

  @RequirePermission('billing:update')
  @Put('/update')
  @ApiOperation({ summary: '更新账单' })
  @ApiBody({ type: UpdateBillingDto })
  update(@Body() dto: UpdateBillingDto, @Req() req: AnyObject) {
    const userId = (req.user as AnyObject).id as string;
    dto.platform = dto.platform || '';
    dto.billingType = dto.billingType || '';
    return this.billingService.update(dto, userId);
  }

  @RequirePermission('billing:delete')
  @Delete('/:id')
  @ApiOperation({ summary: '删除账单（软删除）' })
  @ApiParam({ name: 'id', type: String, description: '账单ID（UUID）' })
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: AnyObject) {
    const userId = (req.user as AnyObject).id as string;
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
  findUser(@Body() dto: QueryBillingDto, @Req() req: AnyObject) {
    const userId = (req.user as AnyObject).id as string;
    dto.userId = userId;
    return this.billingService.findAll(dto);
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
    description: '汇总类型：platform / billingType',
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
    @Req() req: AnyObject,
  ): Promise<PlatformSummary[]> {
    const userId = (req.user as AnyObject).id as string;
    if (!query.userId) {
      query.userId = userId;
    }
    return this.billingService.getSummaryByPlatform(query);
  }
}
