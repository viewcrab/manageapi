// src/modules/auth/api-permission.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Req,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiBody } from '@nestjs/swagger';
import type { Request as RequestReq } from 'express';
import { ApiPermissionService } from './api-permission.service';
import {
  SaveApiPermissionsDto,
  UpdateApiPermissionDto,
} from './dto/api-permission.dto';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';

@ApiTags('接口权限')
@Controller('/api/api-permission')
export class ApiPermissionController {
  constructor(private readonly apiPermissionService: ApiPermissionService) {}

  @Get('/codes')
  @ApiOperation({
    summary:
      '获取所有后端接口权限码（按模块分组，来源为 @RequirePermission 声明）',
  })
  async getAllCodes() {
    return this.apiPermissionService.getAllGroups();
  }

  @Get('/role/:roleId')
  @ApiOperation({ summary: '获取角色已绑定的接口权限码' })
  @ApiParam({ name: 'roleId', type: String, description: '角色ID' })
  async getRoleCodes(@Param('roleId') roleId: string) {
    return this.apiPermissionService.getRoleCodes(roleId);
  }

  @RequirePermission('role:api-permission:assign')
  @Post('/role/:roleId')
  @ApiOperation({ summary: '保存角色的接口权限码（全量覆盖）' })
  @ApiParam({ name: 'roleId', type: String, description: '角色ID' })
  @ApiBody({ type: SaveApiPermissionsDto })
  @UsePipes(new ValidationPipe({ transform: true }))
  async saveRoleCodes(
    @Param('roleId') roleId: string,
    @Body() dto: SaveApiPermissionsDto,
    @Req() req: RequestReq,
  ) {
    const operatorId = (req.user as any)?.id ?? (req.user as any)?.userId;
    await this.apiPermissionService.saveRoleCodes(
      roleId,
      dto.permissionCodes,
      operatorId,
    );
    return { success: true };
  }

  @RequirePermission('role:api-permission:assign')
  @Get('/manage')
  @ApiOperation({
    summary: '获取接口权限管理数据（中文名 + 描述 + 被授权角色）',
  })
  async getManageGroups() {
    return this.apiPermissionService.getManageGroups();
  }

  @RequirePermission('role:api-permission:assign')
  @Put('/code/:code')
  @ApiOperation({ summary: '编辑接口权限码的中文名/描述' })
  @ApiParam({
    name: 'code',
    type: String,
    description: '接口权限码，如 role:create',
  })
  @ApiBody({ type: UpdateApiPermissionDto })
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateCode(
    @Param('code') code: string,
    @Body() dto: UpdateApiPermissionDto,
    @Req() req: RequestReq,
  ) {
    const operatorId = (req.user as any)?.id ?? (req.user as any)?.userId;
    await this.apiPermissionService.updateCode(code, dto, operatorId);
    return { success: true };
  }
}
