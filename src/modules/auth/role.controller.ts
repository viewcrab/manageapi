// controllers/role.controller.ts
import {
  Controller,
  Post,
  Put,
  Delete,
  Get,
  Body,
  Param,
  UsePipes,
  ValidationPipe,
  Query,
  Req,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiQuery,
  getSchemaPath,
} from '@nestjs/swagger';
import { RoleService } from './role.service';
import {
  CreateRoleDto,
  UpdateRoleDto,
  AssignResourcesDto,
  RoleIdDto,
  RoleListQueryDto,
  UpdateRoleResoureDto,
  AssignUsersToRoleDto,
  QueryRoleUsersDto,
} from './dto/auth.dto';
import { RoleDetailVo, RoleWithMenuVo, RoleListVo } from './vo/auth.vo';
import type { Request as RequestReq } from 'express';
import { PaginatedVo } from '@app/common/vo/paginated.vo';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';

@ApiTags('角色管理')
@Controller('/api/role')
export class RoleController {
  private readonly logger = new Logger(RoleController.name);
  constructor(private readonly roleService: RoleService) {}

  @RequirePermission('role:create')
  @Post('/create')
  @ApiOperation({ summary: '创建角色' })
  @ApiBody({ type: CreateRoleDto })
  @ApiResponse({ status: 201, type: RoleWithMenuVo })
  @UsePipes(new ValidationPipe({ transform: true }))
  async create(@Body() dto: CreateRoleDto, @Req() req: RequestReq) {
    const userId = (req.user as AnyObject).userId as string;
    return this.roleService.create(dto, userId);
  }

  @RequirePermission('role:update')
  @Put(':id')
  @ApiOperation({ summary: '更新角色' })
  @ApiParam({ name: 'id', type: String, description: '角色ID' })
  @ApiBody({ type: UpdateRoleDto })
  @ApiResponse({ status: 200, type: RoleWithMenuVo })
  @UsePipes(new ValidationPipe({ transform: true }))
  async update(@Param() { id }: RoleIdDto, @Body() dto: UpdateRoleDto) {
    return this.roleService.update(id, dto);
  }

  @RequirePermission('role:delete')
  @Delete(':id')
  @ApiOperation({ summary: '删除角色（无用户绑定时才允许）' })
  @ApiParam({ name: 'id', type: String, description: '角色ID' })
  @ApiResponse({ status: 204, description: '删除成功' })
  @ApiResponse({ status: 400, description: '角色已被用户使用，无法删除' })
  async remove(@Param() { id }: RoleIdDto) {
    await this.roleService.remove(id);
    return; // 204 No Content
  }

  @RequirePermission('role:resource:assign')
  @Put(':id/resources')
  @ApiOperation({ summary: '给角色分配资源权限（全量覆盖）' })
  @ApiParam({ name: 'id', type: String, description: '角色ID' })
  @ApiBody({ type: AssignResourcesDto })
  @ApiResponse({ status: 200, description: '分配成功' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async assignResources(
    @Param() { id }: RoleIdDto,
    @Body() dto: AssignResourcesDto,
  ) {
    await this.roleService.assignResources(id, dto);
    return { success: true };
  }

  @Get('/msg')
  @ApiOperation({ summary: '获取角色详情（含已授权资源ID列表）' })
  @ApiQuery({ name: 'id', required: true, type: String, description: '角色ID' })
  @ApiResponse({ status: 200, type: RoleDetailVo })
  async findOne(@Query() query: RoleIdDto) {
    return this.roleService.findOne(query.id);
  }

  @Get(':id/menu-tree')
  @ApiOperation({ summary: '获取角色的权限菜单树（用于前端渲染）' })
  @ApiParam({ name: 'id', type: String, description: '角色ID' })
  @ApiQuery({
    name: 'terminal',
    required: false,
    type: String,
    description: '终端类型：PC / APP / MINI_PROGRAM',
  })
  @ApiResponse({ status: 200, type: [RoleWithMenuVo] })
  async getMenuTree(
    @Param() { id }: RoleIdDto,
    @Query('terminal') terminal?: string,
  ) {
    return this.roleService.getMenuTree(id, terminal);
  }

  @Get('/query')
  @ApiOperation({ summary: '获取角色列表（支持按名称模糊搜索）' })
  @ApiQuery({
    name: 'roleName',
    required: false,
    type: String,
    description: '角色名称（模糊搜索）',
  })
  @ApiQuery({
    name: 'system',
    required: false,
    type: String,
    description: '所属系统（精确匹配）',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    example: 1,
    description: '当前页码（默认 1）',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    example: 10,
    description: '每页条数（默认 10，最大 100）',
  })
  @ApiResponse({
    status: 200,
    description: '返回分页角色列表',
    schema: {
      allOf: [
        { $ref: getSchemaPath(PaginatedVo) },
        {
          properties: {
            list: {
              type: 'array',
              items: { $ref: getSchemaPath(RoleListVo) },
            },
          },
        },
      ],
    },
  })
  async findAll(@Query() query: RoleListQueryDto) {
    return this.roleService.findAll(query);
  }

  @Get('/resource')
  @ApiOperation({ summary: '获取角色的资源授权信息' })
  @ApiQuery({
    name: 'roleId',
    required: true,
    type: String,
    description: '角色ID',
  })
  @ApiResponse({ status: 200, type: [RoleWithMenuVo] })
  async findRoleResource(@Query() query: { roleId: string }) {
    return this.roleService.findByRoleId(query.roleId);
  }

  @RequirePermission('role:resource:assign')
  @Post('/resource/update')
  @ApiOperation({ summary: '更新角权权限' })
  @ApiBody({ type: UpdateRoleResoureDto })
  @ApiResponse({ status: 201, type: UpdateRoleResoureDto })
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateResoure(@Body() dto: UpdateRoleResoureDto) {
    return this.roleService.upsertByRoleId(dto);
  }

  @RequirePermission('role:users:assign')
  @Post('/assign-users')
  @ApiOperation({ summary: '批量添加用户到角色' })
  @ApiBody({ type: AssignUsersToRoleDto })
  @ApiResponse({ status: 200, description: '添加成功' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async assignUsersToRole(
    @Body() dto: AssignUsersToRoleDto,
    @Req() req: RequestReq,
  ) {
    const operatorId = (req.user as AnyObject).userId as string;
    return this.roleService.assignUsersToRole(dto, operatorId);
  }

  @Get('/users')
  @ApiOperation({ summary: '获取角色的用户列表' })
  @ApiQuery({
    name: 'roleId',
    required: true,
    type: String,
    description: '角色ID',
  })
  @ApiQuery({
    name: 'system',
    required: false,
    type: String,
    description: '所属系统（精确匹配）',
  })
  @ApiQuery({
    name: 'name',
    required: false,
    type: String,
    description: '用户姓名（模糊搜索）',
  })
  @ApiQuery({
    name: 'userCode',
    required: false,
    type: String,
    description: '用户账号（模糊搜索）',
  })
  @ApiQuery({
    name: 'mobile',
    required: false,
    type: String,
    description: '手机号（模糊搜索）',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: '当前页码（默认 1）',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: '每页条数（默认 10，最大 100）',
  })
  @ApiResponse({ status: 200, description: '返回用户列表' })
  async getRoleUsers(@Query() query: QueryRoleUsersDto) {
    this.logger.log(`参数：${JSON.stringify(query)}`);
    return this.roleService.getRoleUsers(query);
  }

  @RequirePermission('role:users:assign')
  @Delete('/users/:roleId/:userId')
  @ApiOperation({ summary: '从角色中移除用户' })
  @ApiParam({ name: 'roleId', type: String, description: '角色ID' })
  @ApiParam({ name: 'userId', type: String, description: '用户ID' })
  @ApiResponse({ status: 200, description: '移除成功' })
  async removeUserFromRole(
    @Param('roleId') roleId: string,
    @Param('userId') userId: string,
  ) {
    return this.roleService.removeUserFromRole(roleId, userId);
  }
}
