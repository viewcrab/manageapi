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
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { RoleService } from './role.service';
import {
  CreateRoleDto,
  UpdateRoleDto,
  AssignResourcesDto,
  RoleIdDto,
} from './dto/auth.dto';
import { RoleDetailVo, RoleWithMenuVo } from './vo/auth.vo';
import { AuthGuard } from '@nestjs/passport';

@ApiTags('角色管理')
@Controller('/api/roles')
@UseGuards(AuthGuard('jwt'))
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Post('/create')
  @ApiOperation({ summary: '创建角色' })
  @ApiBody({ type: CreateRoleDto })
  @ApiResponse({ status: 201, type: RoleWithMenuVo })
  @UsePipes(new ValidationPipe({ transform: true }))
  async create(@Body() dto: CreateRoleDto) {
    return this.roleService.create(dto);
  }

  @Put(':id')
  @ApiOperation({ summary: '更新角色' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdateRoleDto })
  @ApiResponse({ status: 200, type: RoleWithMenuVo })
  @UsePipes(new ValidationPipe({ transform: true }))
  async update(@Param() { id }: RoleIdDto, @Body() dto: UpdateRoleDto) {
    return this.roleService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除角色（无用户绑定时才允许）' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 204, description: '删除成功' })
  @ApiResponse({ status: 400, description: '角色已被用户使用，无法删除' })
  async remove(@Param() { id }: RoleIdDto) {
    await this.roleService.remove(id);
    return; // 204 No Content
  }

  @Put(':id/resources')
  @ApiOperation({ summary: '给角色分配资源权限（全量覆盖）' })
  @ApiParam({ name: 'id', type: String })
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

  @Get(':id')
  @ApiOperation({ summary: '获取角色详情（含已授权资源ID列表）' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, type: RoleDetailVo })
  async findOne(@Param() { id }: RoleIdDto) {
    return this.roleService.findOne(id);
  }

  @Get(':id/menu-tree')
  @ApiOperation({ summary: '获取角色的权限菜单树（用于前端渲染）' })
  @ApiParam({ name: 'id', type: String })
  @ApiQuery({ name: 'terminal', required: false, type: String })
  @ApiResponse({ status: 200, type: [RoleWithMenuVo] })
  async getMenuTree(
    @Param() { id }: RoleIdDto,
    @Query('terminal') terminal?: string,
  ) {
    return this.roleService.getMenuTree(id, terminal);
  }
}
