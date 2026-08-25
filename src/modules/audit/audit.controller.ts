// src/modules/audit/audit.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { RequirePermission } from '@app/common/decorators/require-permission.decorator';
import { CurrentUserId } from '@app/common/decorators/current-user.decorator';
import {
  CreateFlowDto,
  UpdateFlowDto,
  CreateNodeDto,
  UpdateNodeDto,
  SortNodeDto,
  CreateInstanceDto,
  SubmitDraftDto,
  AuditActionDto,
  WithdrawDto,
  QueryInstanceDto,
  ResubmitDto,
} from './audit.dto';

@ApiTags('审核管理')
@ApiBearerAuth()
@Controller('/api/audit')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  // ==================== 流程模板 ====================

  @RequirePermission('audit:manage')
  @Post('/flow/create')
  @ApiOperation({ summary: '创建审核模板' })
  @ApiBody({ type: CreateFlowDto })
  async createFlow(
    @Body() dto: CreateFlowDto,
    @CurrentUserId() userId: string,
  ) {
    return this.auditService.createFlow(dto, userId);
  }

  @RequirePermission('audit:manage')
  @Put('/flow/update')
  @ApiOperation({ summary: '更新审核模板' })
  @ApiBody({ type: UpdateFlowDto })
  async updateFlow(@Body() dto: UpdateFlowDto) {
    return this.auditService.updateFlow(dto);
  }

  @RequirePermission('audit:manage')
  @Delete('/flow/:id')
  @ApiOperation({ summary: '删除审核模板' })
  @ApiParam({ name: 'id', type: String, description: '审核模板ID' })
  async deleteFlow(@Param('id') id: string) {
    return this.auditService.deleteFlow(id);
  }

  @Get('/flow/list')
  @ApiOperation({ summary: '获取模板列表' })
  async getFlowList() {
    return this.auditService.getFlowList();
  }

  @Get('/flow/:id')
  @ApiOperation({ summary: '获取模板详情' })
  @ApiParam({ name: 'id', type: String, description: '审核模板ID' })
  async getFlowDetail(@Param('id') id: string) {
    return this.auditService.getFlowDetail(id);
  }

  // ==================== 节点模板 ====================

  @RequirePermission('audit:manage')
  @Post('/node/create')
  @ApiOperation({ summary: '创建节点' })
  @ApiBody({ type: CreateNodeDto })
  async createNode(@Body() dto: CreateNodeDto) {
    return this.auditService.createNode(dto);
  }

  @RequirePermission('audit:manage')
  @Put('/node/update')
  @ApiOperation({ summary: '更新节点' })
  @ApiBody({ type: UpdateNodeDto })
  async updateNode(@Body() dto: UpdateNodeDto) {
    return this.auditService.updateNode(dto);
  }

  @RequirePermission('audit:manage')
  @Delete('/node/:id')
  @ApiOperation({ summary: '删除节点' })
  @ApiParam({ name: 'id', type: String, description: '节点ID' })
  async deleteNode(@Param('id') id: string) {
    return this.auditService.deleteNode(id);
  }

  @RequirePermission('audit:manage')
  @Post('/node/sort')
  @ApiOperation({ summary: '调整节点顺序' })
  @ApiBody({ type: SortNodeDto })
  async sortNodes(@Body() dto: SortNodeDto) {
    return this.auditService.sortNodes(dto);
  }

  @Get('/node/list/:flowId')
  @ApiOperation({ summary: '获取流程所有节点' })
  @ApiParam({ name: 'flowId', type: String, description: '流程模板ID' })
  async getNodesByFlowId(@Param('flowId') flowId: string) {
    return this.auditService.getNodesByFlowId(flowId);
  }

  // ==================== 审核实例 ====================

  @Post('/instance/draft')
  @ApiOperation({ summary: '保存草稿' })
  @ApiBody({ type: CreateInstanceDto })
  async saveDraft(
    @Body() dto: CreateInstanceDto,
    @CurrentUserId() userId: string,
  ) {
    return this.auditService.saveDraft(dto, userId);
  }

  @Post('/instance/submit')
  @ApiOperation({ summary: '提交草稿' })
  @ApiBody({ type: SubmitDraftDto })
  async submitDraft(
    @Body() dto: SubmitDraftDto,
    @CurrentUserId() userId: string,
  ) {
    return this.auditService.submitDraft(dto, userId);
  }

  @Post('/instance/audit')
  @ApiOperation({ summary: '审核操作（通过/驳回）' })
  @ApiBody({ type: AuditActionDto })
  async audit(@Body() dto: AuditActionDto, @CurrentUserId() userId: string) {
    return this.auditService.audit(dto, userId);
  }

  @Post('/instance/withdraw')
  @ApiOperation({ summary: '撤回审核' })
  @ApiBody({ type: WithdrawDto })
  async withdraw(@Body() dto: WithdrawDto, @CurrentUserId() userId: string) {
    return this.auditService.withdraw(dto, userId);
  }

  @Post('/instance/abandon/:id')
  @ApiOperation({ summary: '废弃审核' })
  @ApiParam({ name: 'id', type: String, description: '审核实例ID' })
  async abandon(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.auditService.abandon(id, userId);
  }

  @Post('/instance/resubmit/:id')
  @ApiOperation({ summary: '重新提交审核（支持撤回后编辑内容/审核人再提交）' })
  @ApiParam({ name: 'id', type: String, description: '审核实例ID' })
  @ApiBody({ type: ResubmitDto })
  async resubmit(
    @Param('id') id: string,
    @Body() dto: ResubmitDto,
    @CurrentUserId() userId: string,
  ) {
    return this.auditService.resubmit(id, userId, dto);
  }

  @Get('/instance/detail/:id')
  @ApiOperation({ summary: '获取审核详情' })
  @ApiParam({ name: 'id', type: String, description: '审核实例ID' })
  async getInstanceDetail(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
  ) {
    return this.auditService.getInstanceDetail(id, userId);
  }

  @Get('/instance/my')
  @ApiOperation({ summary: '我发起的审核列表' })
  @ApiQuery({
    name: 'flowId',
    required: false,
    type: String,
    description: '流程模板ID（按模板筛选）',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    type: Number,
    description: '审核状态（如 1-通过 2-驳回）',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    example: 1,
    description: '页码（默认 1）',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    example: 10,
    description: '每页条数（默认 10）',
  })
  async getMyInstances(
    @Query() query: QueryInstanceDto,
    @CurrentUserId() userId: string,
  ) {
    return this.auditService.getMyInstances(userId, query);
  }

  @Get('/instance/audited')
  @ApiOperation({ summary: '我已审核的列表' })
  @ApiQuery({
    name: 'flowId',
    required: false,
    type: String,
    description: '流程模板ID（按模板筛选）',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    type: Number,
    description: '审核状态（如 1-通过 2-驳回）',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    example: 1,
    description: '页码（默认 1）',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    example: 10,
    description: '每页条数（默认 10）',
  })
  async getMyAuditedInstances(
    @Query() query: QueryInstanceDto,
    @CurrentUserId() userId: string,
  ) {
    return this.auditService.getMyAuditedInstances(userId, query);
  }

  @Get('/instance/pending')
  @ApiOperation({ summary: '待我审核列表' })
  @ApiQuery({
    name: 'flowId',
    required: false,
    type: String,
    description: '流程模板ID（按模板筛选）',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    type: Number,
    description: '审核状态（如 1-通过 2-驳回）',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    example: 1,
    description: '页码（默认 1）',
  })
  @ApiQuery({
    name: 'pageSize',
    required: false,
    type: Number,
    example: 10,
    description: '每页条数（默认 10）',
  })
  async getPendingInstances(
    @Query() query: QueryInstanceDto,
    @CurrentUserId() userId: string,
  ) {
    return this.auditService.getPendingInstances(userId, query);
  }

  @Get('/instance/drafts')
  @ApiOperation({ summary: '我的草稿列表' })
  async getMyDrafts(@CurrentUserId() userId: string) {
    return this.auditService.getMyDrafts(userId);
  }

  @Get('/instance/versions/:id')
  @ApiOperation({ summary: '获取版本历史' })
  @ApiParam({ name: 'id', type: String, description: '审核实例ID' })
  async getInstanceVersions(@Param('id') id: string) {
    return this.auditService.getInstanceVersions(id);
  }
}
