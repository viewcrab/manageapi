import {
  Controller,
  Post,
  Put,
  Delete,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ResourceModuleService } from './resource-module.service';
import {
  CreateResourceModuleDto,
  UpdateResourceModuleDto,
  QueryResourceModuleDto,
  ModuleIdDto,
} from './dto/resource-module.dto';
import { ResourceModule } from './entities/resource-module.entity';

@ApiTags('资源模块管理')
@ApiBearerAuth()
@Controller('/api/resource-module')
@UseGuards(AuthGuard('jwt'))
export class ResourceModuleController {
  constructor(private readonly moduleService: ResourceModuleService) {}

  @Post('/create')
  @ApiOperation({ summary: '创建资源模块' })
  @ApiResponse({ status: 201, type: ResourceModule })
  async create(@Body() dto: CreateResourceModuleDto, @Req() req: ReqContext) {
    return this.moduleService.create(dto, req.user?.id);
  }

  @Put('/update')
  @ApiOperation({ summary: '更新资源模块（system 不可修改）' })
  @ApiResponse({ status: 200, type: ResourceModule })
  async update(@Body() dto: UpdateResourceModuleDto, @Req() req: ReqContext) {
    return this.moduleService.update(dto, req.user?.id);
  }

  @Delete('/:id')
  @ApiOperation({ summary: '删除资源模块' })
  @ApiResponse({ status: 200, description: '删除成功' })
  async remove(@Param() { id }: ModuleIdDto) {
    await this.moduleService.remove(id);
    return { success: true };
  }

  @Get('/detail/:id')
  @ApiOperation({ summary: '获取模块详情' })
  @ApiResponse({ status: 200, type: ResourceModule })
  async findOne(@Param() { id }: ModuleIdDto) {
    return this.moduleService.findOne(id);
  }

  @Get('/query')
  @ApiOperation({ summary: '分页查询模块列表' })
  @ApiResponse({ status: 200, description: '返回分页列表' })
  async findAll(@Query() query: QueryResourceModuleDto) {
    return this.moduleService.findAll(query);
  }

  @Get('/check-system')
  @ApiOperation({ summary: '检查 system 是否可用' })
  @ApiQuery({ name: 'system', required: true, type: String })
  @ApiQuery({ name: 'excludeId', required: false, type: String })
  async checkSystem(
    @Query('system') system: string,
    @Query('excludeId') excludeId?: string,
  ) {
    const available = await this.moduleService.checkSystemAvailable(system, excludeId);
    return { available };
  }
}