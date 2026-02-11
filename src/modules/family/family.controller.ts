import {
  Controller,
  Get,
  UseGuards,
  Request,
  Post,
  Body,
  Req,
  Query,
  ParseIntPipe,
  ValidationPipe,
  Param,
  Put,
  Delete,
} from '@nestjs/common';
import { FamilyService } from './family.service';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { CreateFamilyDto, FamilyResponseDto, InviteFamilyMemberDto, ApplyFamilyMemberDto, AuditMemberDto } from './dto/family.dto';
import type { Request as RequestReq } from 'express';

@ApiTags('家庭')
@Controller('/api/family')
export class FamilyController {
  constructor(private readonly familyService: FamilyService) {}
  @UseGuards(AuthGuard('jwt'))
  @Post('/create')
  @ApiOperation({ summary: '创建家庭' })
  @ApiResponse({ status: 0, description: '用户创建成功' })
  @ApiResponse({ status: 400, description: '请求参数错误' })
  async createFamily(@Body() data: CreateFamilyDto, @Req() req: AnyObject) {
    const ownerId = (req.user as AnyObject).userId as string;
    data.ownerId = ownerId;
    return await this.familyService.create(data);
  }
  @UseGuards(AuthGuard('jwt'))
  @Get('/query')
  async findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize = 10,
    @Query('keyword') keyword?: string, // 👈 新增搜索关键词
  ) {
    return this.familyService.findAllWithOwner(page, pageSize, keyword);
  }
  @ApiTags('邀请用户加入家庭')
  @UseGuards(AuthGuard('jwt'))
  @Post('/invite')
  async inviteUser(
    @Body(new ValidationPipe({ transform: true })) data: InviteFamilyMemberDto,
  ) {
    return await this.familyService.inviteToFamily(data.uesrId, data.familyId);
  }

  @ApiTags('用户申请加入家庭')
  @UseGuards(AuthGuard('jwt'))
  @Post('/apply')
  async applyUser(
    @Body(new ValidationPipe({ transform: true })) data: ApplyFamilyMemberDto,
    @Req() req: RequestReq,
  ) {
    const userId = req.user?.userId;
    if (userId) {
      return await this.familyService.applyToFamily(userId, data.familyId);
    }
  }

  @ApiTags('获取家庭成员列表')
  @UseGuards(AuthGuard('jwt'))
  @Get('/:familyId/members')
  @ApiOperation({ summary: '获取家庭成员列表' })
  @ApiQuery({ name: 'status', required: false, type: Number, description: '状态：0-待审核, 1-已通过, 2-已拒绝, 4-邀请中' })
  async getFamilyMembers(
    @Param('familyId') familyId: string,
    @Query('status') status?: number,
  ) {
    return await this.familyService.getFamilyMembers(familyId, status);
  }

  @ApiTags('审核家庭成员')
  @UseGuards(AuthGuard('jwt'))
  @Post('/audit')
  @ApiOperation({ summary: '审核家庭成员申请' })
  async auditMember(
    @Body(new ValidationPipe({ transform: true })) data: AuditMemberDto,
    @Req() req: RequestReq,
  ) {
    const operatorId = req.user?.userId;
    return await this.familyService.auditMember(data, operatorId);
  }

  @ApiTags('移除家庭成员')
  @UseGuards(AuthGuard('jwt'))
  @Delete('/members/:familyId/:memberId')
  @ApiOperation({ summary: '从家庭中移除成员' })
  @ApiResponse({ status: 200, description: '移除成功' })
  async removeMember(
    @Param('familyId') familyId: string,
    @Param('memberId') memberId: string,
    @Req() req: RequestReq,
  ) {
    const operatorId = req.user?.userId;
    return await this.familyService.removeMember(familyId, memberId, operatorId);
  }
}
