import {
  Controller,
  Post,
  Put,
  Delete,
  Get,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';
import { ResourceModuleService } from './resource-module.service';
import {
  CreateResourceModuleDto,
  UpdateResourceModuleDto,
  QueryResourceModuleDto,
  ModuleIdDto,
} from './dto/resource-module.dto';
import { ResourceModule } from './entities/resource-module.entity';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';

@ApiTags('资源模块管理')
@ApiBearerAuth()
@Controller('/api/resource-module')
export class ResourceModuleController {
  constructor(private readonly moduleService: ResourceModuleService) {}

  @RequirePermission('resource-module:create')
  @Post('/create')
  @ApiOperation({ summary: '创建资源模块' })
  @ApiBody({ type: CreateResourceModuleDto })
  @ApiResponse({ status: 201, type: ResourceModule })
  async create(
    @Body() dto: CreateResourceModuleDto,
    @CurrentUserId() userId: string,
  ) {
    return this.moduleService.create(dto, userId);
  }

  @RequirePermission('resource-module:update')
  @Put('/update')
  @ApiOperation({ summary: '更新资源模块（system 不可修改）' })
  @ApiBody({ type: UpdateResourceModuleDto })
  @ApiResponse({ status: 200, type: ResourceModule })
  async update(@Body() dto: UpdateResourceModuleDto) {
    return this.moduleService.update(dto);
  }

  @RequirePermission('resource-module:delete')
  @Delete('/:id')
  @ApiOperation({ summary: '删除资源模块' })
  @ApiParam({ name: 'id', type: String, description: '模块ID' })
  @ApiResponse({ status: 200, description: '删除成功' })
  async remove(@Param() { id }: ModuleIdDto) {
    await this.moduleService.remove(id);
    return { success: true };
  }

  @Get('/detail/:id')
  @ApiOperation({ summary: '获取模块详情' })
  @ApiParam({ name: 'id', type: String, description: '模块ID' })
  @ApiResponse({ status: 200, type: ResourceModule })
  async findOne(@Param() { id }: ModuleIdDto) {
    return this.moduleService.findOne(id);
  }

  @Get('/query')
  @ApiOperation({ summary: '分页查询模块列表' })
  @ApiQuery({
    name: 'name',
    required: false,
    type: String,
    description: '模块名称（模糊搜索）',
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
    description: '页码',
    example: 1,
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    description: '每页数量',
    example: 10,
  })
  @ApiResponse({ status: 200, description: '返回分页列表' })
  async findAll(@Query() query: QueryResourceModuleDto) {
    return this.moduleService.findAll(query);
  }

  @Get('/check-system')
  @ApiOperation({ summary: '检查 system 是否可用' })
  @ApiQuery({
    name: 'system',
    required: true,
    type: String,
    description: '系统标识',
    example: 'USER',
  })
  @ApiQuery({
    name: 'excludeId',
    required: false,
    type: String,
    description: '需排除的模块ID（更新场景下排除自身）',
  })
  async checkSystem(
    @Query('system') system: string,
    @Query('excludeId') excludeId?: string,
  ) {
    const available = await this.moduleService.checkSystemAvailable(
      system,
      excludeId,
    );
    return { available };
  }
}
