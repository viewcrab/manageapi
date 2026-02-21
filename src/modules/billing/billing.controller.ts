// billing.controller.ts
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
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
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
import { AuthGuard } from '@nestjs/passport';
@Controller('/api/billings')
@UseGuards(AuthGuard('jwt'))
export class BillingController {
  constructor(private readonly billingService: BillingService) {}
  @Post('/create')
  @ApiOperation({ summary: '创建新账单' })
  @ApiResponse({ status: 201, description: '账单创建成功', type: Billing })
  @ApiResponse({ status: 400, description: '请求参数错误' })
  @UsePipes(new ValidationPipe({ transform: true }))
  create(@Body() dto: CreateBillingDto, @Req() req: AnyObject) {
    const userId = (req.user as AnyObject).userId as string;
    return this.billingService.create(dto, userId);
  }

  @Post('/create/input')
  @ApiOperation({ summary: '创建收入' })
  @ApiResponse({ status: 201, description: '账单创建成功', type: Billing })
  @ApiResponse({ status: 400, description: '请求参数错误' })
  @UsePipes(new ValidationPipe({ transform: true }))
  createInput(@Body() dto: CreateInputDto, @Req() req: AnyObject) {
    const userId = (req.user as AnyObject).userId as string;
    return this.billingService.create(dto, userId);
  }

  @Put('/update')
  @UsePipes(new ValidationPipe({ transform: true }))
  update(@Body() dto: UpdateBillingDto, @Req() req: AnyObject) {
    const userId = (req.user as AnyObject).userId as string;
    dto.platform = dto.platform || '';
    dto.billingType = dto.billingType || '';
    return this.billingService.update(dto, userId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: AnyObject) {
    const userId = (req.user as AnyObject).userId as string;
    return this.billingService.softRemove(id, userId);
  }

  @Post('/query')
  @UsePipes(new ValidationPipe({ transform: true }))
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
  findAll(@Body() dto: QueryBillingDto) {
    return this.billingService.findAll(dto);
  }

  @Post('/query')
  @UsePipes(new ValidationPipe({ transform: true }))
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
    const userId = (req.user as AnyObject).userId as string;
    dto.userId = userId;
    return this.billingService.findAll(dto);
  }

  @Get('/summary/platform')
  @ApiOperation({ summary: '按平台汇总账单金额' })
  @ApiQuery({ name: 'userId', required: false, type: String })
  @ApiQuery({ name: 'type', required: true, type: String })
  @ApiQuery({ name: 'startTime', required: false, type: String })
  @ApiQuery({ name: 'endTime', required: false, type: String })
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
  @UsePipes(new ValidationPipe({ transform: true }))
  async getSummaryByPlatform(
    @Query() query: BillingSummaryDto,
    @Req() req: AnyObject,
  ): Promise<PlatformSummary[]> {
    const userId = (req.user as AnyObject).userId as string;
    if (!query.userId) {
      query.userId = userId;
    }
    return this.billingService.getSummaryByPlatform(query);
  }
}
