// src/modules/employee/employee.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Query,
  Param,
  Req,
  UsePipes,
  ValidationPipe,
  ParseIntPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';
import { EmployeeService } from './employee.service';
import { EmployeeLogService } from './employee-log.service';
import {
  CreateEmployeeDto,
  UpdateEmployeeDto,
  ResignEmployeeDto,
  QueryEmployeeDto,
} from './employee.dto';

@ApiTags('员工管理')
@ApiBearerAuth()
@Controller('/api/employee')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class EmployeeController {
  constructor(
    private readonly employeeService: EmployeeService,
    private readonly employeeLogService: EmployeeLogService,
  ) {}

  @RequirePermission('employee:create')
  @Post('/create')
  @ApiOperation({
    summary: '创建员工',
    description: '将已有用户设为员工，工号不传自动生成',
  })
  @ApiBody({ type: CreateEmployeeDto })
  @ApiResponse({ status: 201, description: '创建成功' })
  create(@Body() dto: CreateEmployeeDto, @CurrentUserId() operatorId: string) {
    return this.employeeService.create(dto, operatorId);
  }

  @RequirePermission('employee:update')
  @Put('/update')
  @ApiOperation({
    summary: '更新员工信息',
    description: '乐观锁更新，版本冲突返回 409',
  })
  @ApiBody({ type: UpdateEmployeeDto })
  @ApiResponse({ status: 200, description: '更新成功' })
  update(@Body() dto: UpdateEmployeeDto, @CurrentUserId() operatorId: string) {
    return this.employeeService.update(dto.userId, dto, operatorId);
  }

  @RequirePermission('employee:delete')
  @Delete('/:userId')
  @ApiOperation({
    summary: '删除员工',
    description: '逻辑删除，同时软删附件、移出架构',
  })
  @ApiParam({ name: 'userId', type: 'string', description: '用户ID' })
  remove(@Param('userId') userId: string, @CurrentUserId() operatorId: string) {
    return this.employeeService.delete(userId, operatorId);
  }

  @RequirePermission('employee:update')
  @Post('/resign/:userId')
  @ApiOperation({
    summary: '员工离职',
    description: '状态置为离职，移出所有架构，下级上级置空',
  })
  @ApiParam({ name: 'userId', type: 'string', description: '用户ID' })
  @ApiBody({ type: ResignEmployeeDto, required: false })
  resign(
    @Param('userId') userId: string,
    @Body() dto: ResignEmployeeDto,
    @CurrentUserId() operatorId: string,
    @Req() req: Request,
  ) {
    return this.employeeService.resign(
      userId,
      dto,
      operatorId,
      req.ip,
      req.headers['user-agent'],
    );
  }

  @RequirePermission('employee:update')
  @Post('/restore/:userId')
  @ApiOperation({
    summary: '恢复员工',
    description: '恢复已逻辑删除的员工及其架构关系',
  })
  @ApiParam({ name: 'userId', type: 'string', description: '用户ID' })
  restore(
    @Param('userId') userId: string,
    @CurrentUserId() operatorId: string,
  ) {
    return this.employeeService.restore(userId, operatorId);
  }

  @RequirePermission('employee:manage')
  @Get('/query')
  @ApiOperation({ summary: '分页查询员工列表' })
  @ApiQuery({
    name: 'keyword',
    required: false,
    description: '关键字（工号/姓名/账号）',
  })
  @ApiQuery({
    name: 'architectureId',
    required: false,
    description: '架构节点ID',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: '状态：probation/active/resigned',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, example: 10 })
  list(@Query() query: QueryEmployeeDto) {
    return this.employeeService.findList(query);
  }

  @RequirePermission('employee:manage')
  @Get('/detail/:userId')
  @ApiOperation({
    summary: '员工详情',
    description: '含附件、下级列表，银行卡/电话脱敏',
  })
  @ApiParam({ name: 'userId', type: 'string', description: '用户ID' })
  detail(@Param('userId') userId: string) {
    return this.employeeService.findDetail(userId);
  }

  @RequirePermission('employee:create')
  @Get('/check-user/:userId')
  @ApiOperation({ summary: '检查用户是否可设为员工' })
  @ApiParam({ name: 'userId', type: 'string', description: '用户ID' })
  checkUser(@Param('userId') userId: string) {
    return this.employeeService.checkUserAvailable(userId);
  }

  @RequirePermission('employee:manage')
  @Get('/logs/:userId')
  @ApiOperation({ summary: '员工操作日志（分页）' })
  @ApiParam({ name: 'userId', type: 'string', description: '用户ID' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, example: 10 })
  logs(
    @Param('userId') userId: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize = 10,
  ) {
    return this.employeeLogService.findByEmployee(userId, page, pageSize);
  }
}
