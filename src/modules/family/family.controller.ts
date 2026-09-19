// modules/family/family.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  ParseIntPipe,
  ValidationPipe,
  Param,
  Delete,
  UsePipes,
} from '@nestjs/common';
import { FamilyService } from './family.service';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import {
  CreateFamilyDto,
  InviteFamilyMemberDto,
  BatchInviteFamilyMemberDto,
  ApplyFamilyMemberDto,
  AuditMemberDto,
  QuitFamilyDto,
} from './dto/family.dto';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';

@ApiTags('家庭')
@Controller('/api/family')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class FamilyController {
  constructor(private readonly familyService: FamilyService) {}

  @Post('/create')
  @ApiOperation({ summary: '创建家庭' })
  @ApiResponse({ status: 0, description: '用户创建成功' })
  @ApiResponse({ status: 400, description: '请求参数错误' })
  @ApiBody({ type: CreateFamilyDto, description: '创建家庭请求体' })
  async createFamily(
    @Body() data: CreateFamilyDto,
    @CurrentUserId() ownerId: string,
  ) {
    data.ownerId = ownerId;
    return await this.familyService.create(data);
  }

  @Get('/mine')
  @ApiOperation({
    summary: '我加入的家庭（含已通过成员，isMe / 操作权限由服务端判定）',
  })
  @ApiResponse({ status: 200, description: '返回我所在的家庭列表' })
  async getMyFamilies(@CurrentUserId() userId: string) {
    return await this.familyService.getMyFamilies(userId);
  }

  @ApiTags('退出家庭')
  @Post('/quit')
  @ApiOperation({ summary: '主动退出家庭（家主不能退出）' })
  @ApiBody({ type: QuitFamilyDto, description: '退出家庭请求体' })
  async quitFamily(
    @Body() data: QuitFamilyDto,
    @CurrentUserId() userId: string,
  ) {
    return await this.familyService.quitFamily(userId, data.familyId);
  }

  @Get('/query')
  @ApiOperation({ summary: '分页查询家庭列表' })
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
  @ApiQuery({
    name: 'keyword',
    required: false,
    type: String,
    description: '搜索关键词',
  })
  async findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize = 10,
    @Query('keyword') keyword?: string,
  ) {
    return this.familyService.findAllWithOwner(page, pageSize, keyword);
  }

  @ApiTags('邀请用户加入家庭')
  @Post('/invite')
  @ApiOperation({ summary: '邀请用户加入家庭（单个或批量）' })
  @ApiBody({
    type: InviteFamilyMemberDto,
    description:
      '单个邀请传 familyId + uesrId；批量邀请传 familyId + userIds 数组',
  })
  async inviteUser(
    @Body() data: InviteFamilyMemberDto | BatchInviteFamilyMemberDto,
  ) {
    if ('userIds' in data) {
      return await this.familyService.batchInviteToFamily(
        data.userIds,
        data.familyId,
      );
    } else {
      return await this.familyService.inviteToFamily(
        data.uesrId,
        data.familyId,
      );
    }
  }

  @ApiTags('用户申请加入家庭')
  @Post('/apply')
  @ApiOperation({ summary: '用户申请加入家庭' })
  @ApiBody({
    type: ApplyFamilyMemberDto,
    description: '用户申请加入家庭请求体',
  })
  async applyUser(
    @Body() data: ApplyFamilyMemberDto,
    @CurrentUserId() userId: string,
  ) {
    return await this.familyService.applyToFamily(userId, data.familyId);
  }

  @ApiTags('获取家庭成员列表')
  @Get('/members')
  @ApiOperation({ summary: '获取家庭成员列表' })
  @ApiQuery({
    name: 'familyId',
    required: true,
    type: String,
    description: '家庭ID',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    type: Number,
    description: '状态：0-待审核, 1-已通过, 2-已拒绝, 4-邀请中',
  })
  async getFamilyMembers(
    @Query('familyId') familyId: string,
    @Query('status', new ParseIntPipe({ optional: true })) status?: number,
    @CurrentUserId() operatorId?: string,
  ) {
    return await this.familyService.getFamilyMembers(
      familyId,
      status,
      operatorId,
    );
  }

  @ApiTags('审核家庭成员')
  @Post('/audit')
  @ApiOperation({ summary: '审核家庭成员申请' })
  @ApiBody({ type: AuditMemberDto, description: '审核成员请求体' })
  async auditMember(
    @Body() data: AuditMemberDto,
    @CurrentUserId() operatorId: string,
  ) {
    return await this.familyService.auditMember(data, operatorId);
  }

  @ApiTags('移除家庭成员')
  @Delete('/members/:familyId/:memberId')
  @ApiOperation({ summary: '从家庭中移除成员' })
  @ApiResponse({ status: 200, description: '移除成功' })
  @ApiParam({ name: 'familyId', type: String, description: '家庭ID' })
  @ApiParam({ name: 'memberId', type: String, description: '成员ID' })
  async removeMember(
    @Param('familyId') familyId: string,
    @Param('memberId') memberId: string,
    @CurrentUserId() operatorId: string,
  ) {
    return await this.familyService.removeMember(
      familyId,
      memberId,
      operatorId,
    );
  }
}
