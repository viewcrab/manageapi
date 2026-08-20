import {
  Controller,
  Get,
  UseGuards,
  Post,
  Body,
  Req,
  Query,
  ParseIntPipe,
  ValidationPipe,
  Param,
  Delete,
  UsePipes,
} from '@nestjs/common';
import { ArchitectureService } from './architecture.service';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import {
  CreateArchitectureDto,
  UpdateArchitectureDto,
  AssignArchitectureUsersDto,
  SetMemberRoleDto,
} from './dto/architecture.dto';

@ApiTags('架构')
@Controller('/api/architecture')
@UseGuards(AuthGuard('jwt'))
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class ArchitectureController {
  constructor(private readonly architectureService: ArchitectureService) {}

  @Post('/create')
  @ApiOperation({ summary: '创建架构' })
  async create(@Body() data: CreateArchitectureDto) {
    return await this.architectureService.create(data);
  }

  @Post('/update')
  @ApiOperation({ summary: '更新架构' })
  async update(@Body() data: UpdateArchitectureDto) {
    return await this.architectureService.update(data);
  }

  @Delete('/delete/:id')
  @ApiOperation({ summary: '删除架构' })
  async remove(@Param('id') id: string) {
    return await this.architectureService.delete(id);
  }

  @Get('/tree')
  @ApiOperation({ summary: '获取架构树（管理端）' })
  async tree(@Query('keyword') keyword?: string) {
    return await this.architectureService.getTree(keyword);
  }

  @Get('/my')
  @ApiOperation({ summary: '获取我的架构树' })
  async myTree(@Req() req: AnyObject) {
    const userId = (req.user as AnyObject).id as string;
    return await this.architectureService.getMyTree(userId);
  }

  @Get('/:id/members')
  @ApiOperation({ summary: '获取架构下成员（分页）' })
  async members(
    @Param('id') id: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize = 20,
  ) {
    return await this.architectureService.getMembers(id, page, pageSize);
  }

  @Post('/:id/users')
  @ApiOperation({ summary: '批量添加成员' })
  async assignUsers(
    @Param('id') id: string,
    @Body() data: AssignArchitectureUsersDto,
  ) {
    return await this.architectureService.assignUsers(id, data.userIds);
  }

  @Post('/:id/users/:userId/role')
  @ApiOperation({ summary: '设置/取消成员角色（负责人）' })
  async setMemberRole(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body() data: SetMemberRoleDto,
  ) {
    return await this.architectureService.setMemberRole(id, userId, data.role);
  }

  @Delete('/:id/users/:userId')
  @ApiOperation({ summary: '移除成员' })
  async removeUser(@Param('id') id: string, @Param('userId') userId: string) {
    return await this.architectureService.removeUser(id, userId);
  }
}
