import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  ParseIntPipe,
  ValidationPipe,
  Param,
  Delete,
  UsePipes,
} from '@nestjs/common';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';
import { ArchitectureService } from './architecture.service';
import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import {
  CreateArchitectureDto,
  UpdateArchitectureDto,
  AssignArchitectureUsersDto,
  SetMemberRoleDto,
} from './dto/architecture.dto';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';

@ApiTags('架构')
@Controller('/api/architecture')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class ArchitectureController {
  constructor(private readonly architectureService: ArchitectureService) {}

  @RequirePermission('architecture:create')
  @Post('/create')
  @ApiOperation({ summary: '创建架构' })
  @ApiBody({ type: CreateArchitectureDto })
  async create(@Body() data: CreateArchitectureDto) {
    return await this.architectureService.create(data);
  }

  @RequirePermission('architecture:update')
  @Post('/update')
  @ApiOperation({ summary: '更新架构' })
  @ApiBody({ type: UpdateArchitectureDto })
  async update(@Body() data: UpdateArchitectureDto) {
    return await this.architectureService.update(data);
  }

  @RequirePermission('architecture:delete')
  @Delete('/delete/:id')
  @ApiOperation({ summary: '删除架构' })
  @ApiParam({ name: 'id', type: String, description: '架构ID' })
  async remove(@Param('id') id: string) {
    return await this.architectureService.delete(id);
  }

  @Get('/tree')
  @ApiOperation({ summary: '获取架构树（管理端）' })
  @ApiQuery({
    name: 'keyword',
    required: false,
    type: String,
    description: '关键词（按名称过滤）',
  })
  async tree(@Query('keyword') keyword?: string) {
    return await this.architectureService.getTree(keyword);
  }

  @Get('/my')
  @ApiOperation({ summary: '获取我的架构树' })
  async myTree(@CurrentUserId() userId: string) {
    return await this.architectureService.getMyTree(userId);
  }

  @Get('/:id/members')
  @ApiOperation({ summary: '获取架构下成员（分页）' })
  @ApiParam({ name: 'id', type: String, description: '架构ID' })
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
    example: 20,
  })
  async members(
    @Param('id') id: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize = 20,
  ) {
    return await this.architectureService.getMembers(id, page, pageSize);
  }

  @RequirePermission('architecture:users:assign')
  @Post('/:id/users')
  @ApiOperation({ summary: '批量添加成员' })
  @ApiParam({ name: 'id', type: String, description: '架构ID' })
  @ApiBody({ type: AssignArchitectureUsersDto })
  async assignUsers(
    @Param('id') id: string,
    @Body() data: AssignArchitectureUsersDto,
  ) {
    return await this.architectureService.assignUsers(id, data.userIds);
  }

  @RequirePermission('architecture:users:assign')
  @Post('/:id/users/:userId/role')
  @ApiOperation({ summary: '设置/取消成员角色（负责人）' })
  @ApiParam({ name: 'id', type: String, description: '架构ID' })
  @ApiParam({ name: 'userId', type: String, description: '用户ID' })
  @ApiBody({ type: SetMemberRoleDto })
  async setMemberRole(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body() data: SetMemberRoleDto,
  ) {
    return await this.architectureService.setMemberRole(id, userId, data.role);
  }

  @RequirePermission('architecture:users:assign')
  @Delete('/:id/users/:userId')
  @ApiOperation({ summary: '移除成员' })
  @ApiParam({ name: 'id', type: String, description: '架构ID' })
  @ApiParam({ name: 'userId', type: String, description: '用户ID' })
  async removeUser(@Param('id') id: string, @Param('userId') userId: string) {
    return await this.architectureService.removeUser(id, userId);
  }
}
