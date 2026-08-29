// src/modules/employee/employee-attachment.controller.ts
import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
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
import { EmployeeAttachmentService } from './employee-attachment.service';
import { UploadAttachmentDto } from './employee.dto';

@ApiTags('员工管理')
@ApiBearerAuth()
@Controller('/api/employee/attachment')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class EmployeeAttachmentController {
  constructor(private readonly attachmentService: EmployeeAttachmentService) {}

  @RequirePermission('employee:update')
  @Post('/upload')
  @ApiOperation({
    summary: '上传附件',
    description: 'fileId 为 file_record.id，文件名/大小从文件记录读取',
  })
  @ApiBody({ type: UploadAttachmentDto })
  @ApiResponse({ status: 201, description: '上传成功' })
  upload(
    @Body() dto: UploadAttachmentDto,
    @CurrentUserId() operatorId: string,
  ) {
    return this.attachmentService.upload(dto, operatorId);
  }

  @RequirePermission('employee:update')
  @Delete('/:id')
  @ApiOperation({ summary: '删除附件', description: '逻辑删除' })
  @ApiParam({ name: 'id', type: 'string', description: '附件ID' })
  remove(@Param('id') id: string, @CurrentUserId() operatorId: string) {
    return this.attachmentService.delete(id, operatorId);
  }

  @RequirePermission('employee:manage')
  @Get('/list/:userId')
  @ApiOperation({ summary: '附件列表', description: '含文件访问 URL' })
  @ApiParam({ name: 'userId', type: 'string', description: '用户ID' })
  list(@Param('userId') userId: string) {
    return this.attachmentService.findList(userId);
  }

  @RequirePermission('employee:manage')
  @Get('/category/:userId')
  @ApiOperation({ summary: '按分类查询附件' })
  @ApiParam({ name: 'userId', type: 'string', description: '用户ID' })
  @ApiQuery({ name: 'category', required: true, description: '附件分类' })
  byCategory(
    @Param('userId') userId: string,
    @Query('category') category: string,
  ) {
    return this.attachmentService.findByCategory(userId, category);
  }
}
