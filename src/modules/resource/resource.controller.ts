// modules/resource/resource.controller.ts
import {
  Controller,
  Post,
  Body,
  UsePipes,
  ValidationPipe,
  HttpStatus,
  Put,
  Patch,
  Delete,
  Param,
  Get,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { ResourceService } from './resource.service';
import {
  CreateResourceDto,
  ResourceIdDto,
  UpdateResourceDto,
  MoveResourceDto,
  ResourceTreeQueryDto,
  ResourceElemntQueryDto,
} from './dto/resource.dto';
import { ResourceTreeVo } from './vo/resource.vo';
import { Resource } from './entities/resource.entity';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';

@ApiTags('资源管理')
@Controller('/api/resource')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class ResourceController {
  constructor(private readonly resourceService: ResourceService) {}

  @RequirePermission('resource:create')
  @Post('/create')
  @ApiOperation({ summary: '添加新资源' })
  @ApiBody({ type: CreateResourceDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: '资源创建成功',
    type: Resource,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: '请求参数错误' })
  async create(@Body() dto: CreateResourceDto): Promise<Resource> {
    return await this.resourceService.create(dto);
  }

  @RequirePermission('resource:update')
  @Put('/update')
  @ApiOperation({ summary: '更新资源' })
  @ApiBody({ type: UpdateResourceDto })
  @ApiResponse({ status: 200, type: Resource })
  @ApiResponse({ status: 404, description: '资源不存在' })
  async update(@Body() dto: UpdateResourceDto): Promise<Resource> {
    return await this.resourceService.update(dto);
  }

  @RequirePermission('resource:update')
  @Patch('/move')
  @ApiOperation({ summary: '移动资源节点' })
  @ApiBody({ type: MoveResourceDto })
  @ApiResponse({ status: 200, description: '移动成功', type: Resource })
  async move(@Body() { targetPid, id, targetIndex }: MoveResourceDto): Promise<Resource> {
    return await this.resourceService.move(id, targetPid, targetIndex);
  }

  @RequirePermission('resource:delete')
  @Delete('/delete/:id')
  @ApiOperation({ summary: '删除资源（无子节点时才允许）' })
  @ApiParam({ name: 'id', type: String, description: '要删除的资源ID' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: '删除成功' })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: '该资源存在子资源，无法删除',
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: '资源不存在' })
  async remove(@Param('id') id: string) {
    return await this.resourceService.remove(id);
  }

  @Get('/tree')
  @ApiOperation({ summary: '获取资源树形结构' })
  @ApiQuery({
    name: 'system',
    required: true,
    type: String,
    description: '所属系统（必填）',
    example: 'ADMIN',
  })
  @ApiQuery({
    name: 'terminal',
    required: false,
    type: String,
    description: '终端类型过滤（可选）',
    example: 'WEB',
  })
  @ApiResponse({
    status: 200,
    description: '返回嵌套树形结构',
    type: [ResourceTreeVo],
  })
  async getTree(
    @Query() query: ResourceTreeQueryDto,
  ): Promise<ResourceTreeVo[]> {
    return this.resourceService.getTree(query);
  }

  @Get('/tree/menu')
  @ApiOperation({ summary: '获取菜单资源树形结构' })
  @ApiQuery({
    name: 'system',
    required: true,
    type: String,
    description: '所属系统（必填）',
    example: 'ADMIN',
  })
  @ApiQuery({
    name: 'terminal',
    required: false,
    type: String,
    description: '终端类型过滤（可选）',
    example: 'WEB',
  })
  @ApiResponse({
    status: 200,
    description: '返回嵌套树形结构',
    type: [ResourceTreeVo],
  })
  async getTreeMenu(
    @Query() query: ResourceTreeQueryDto,
  ): Promise<ResourceTreeVo[]> {
    return this.resourceService.getTreeMenu(query);
  }

  @Get('/children')
  @ApiOperation({ summary: '获取资源子节点列表' })
  @ApiQuery({
    name: 'system',
    required: true,
    type: String,
    description: '所属系统（必填）',
    example: 'ADMIN',
  })
  @ApiQuery({
    name: 'pid',
    required: true,
    type: String,
    description: '父节点ID',
    example: 'menu_user_manage',
  })
  @ApiResponse({ status: 200, description: '返回子节点列表', type: [Resource] })
  async getResoureChildren(
    @Query() query: ResourceElemntQueryDto,
  ): Promise<Resource[]> {
    return this.resourceService.getResoureChildren(query);
  }
}
