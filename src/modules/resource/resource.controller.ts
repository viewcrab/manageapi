// resource.controller.ts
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
  UseGuards,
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
import { AuthGuard } from '@nestjs/passport';
@ApiTags('资源管理')
@Controller('/api/resource')
@UseGuards(AuthGuard('jwt'))
export class ResourceController {
  constructor(private readonly resourceService: ResourceService) {}

  @Post('/create')
  @ApiOperation({
    summary: '添加新资源',
    description: `
      创建一个资源节点（菜单、页面或按钮）。
      - 若为子资源，请提供有效的 \`pid\`
      - 同一系统内 \`resourcePath\` 必须唯一
    `,
  })
  @ApiBody({ type: CreateResourceDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: '资源创建成功',
    type: Resource,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: '请求参数错误（如 resourcePath 重复、父子 system 不一致等）',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: '父资源 ID 不存在',
  })
  @UsePipes(new ValidationPipe({ transform: true }))
  async create(@Body() dto: CreateResourceDto): Promise<Resource> {
    return await this.resourceService.create(dto);
  }

  @Put('/update')
  @ApiOperation({ summary: '更新资源' })
  @ApiResponse({ status: 200, type: Resource })
  @ApiResponse({ status: 404, description: '资源不存在' })
  @UsePipes(new ValidationPipe({ transform: true }))
  async update(@Body() dto: UpdateResourceDto): Promise<Resource> {
    return await this.resourceService.update(dto);
  }

  @Patch('/move')
  @ApiOperation({ summary: '移动资源节点' })
  @ApiParam({ name: 'id', type: String, description: '要移动的资源ID' })
  @ApiBody({ type: MoveResourceDto })
  @ApiResponse({ status: 200, description: '移动成功', type: Resource })
  async move(@Body() { targetPid, id }: MoveResourceDto): Promise<Resource> {
    return await this.resourceService.move(id, targetPid);
  }

  @Delete('/delete/:id')
  @ApiOperation({ summary: '删除资源（无子节点时才允许）' })
  @ApiParam({
    name: 'id',
    type: String,
    description: '要删除的资源ID',
  })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: '删除成功',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: '该资源存在子资源，无法删除',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: '资源不存在',
  })
  async remove(@Param() { id }: ResourceIdDto) {
    return await this.resourceService.remove(id);
  }

  @Get('/tree')
  @ApiOperation({ summary: '获取资源树形结构' })
  @ApiQuery({ name: 'system', required: true, type: String })
  @ApiQuery({ name: 'terminal', required: false, type: String })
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
  @ApiOperation({ summary: '获取资源树形结构' })
  @ApiQuery({ name: 'system', required: true, type: String })
  @ApiQuery({ name: 'terminal', required: false, type: String })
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
  @ApiOperation({ summary: '获取资源树形结构' })
  @ApiQuery({ name: 'system', required: true, type: String })
  @ApiQuery({ name: 'terminal', required: false, type: String })
  @ApiResponse({
    status: 200,
    description: '返回嵌套树形结构',
    type: [Resource],
  })
  async getResoureChildren(
    @Query() query: ResourceElemntQueryDto,
  ): Promise<Resource[]> {
    return this.resourceService.getResoureChildren(query);
  }
}
