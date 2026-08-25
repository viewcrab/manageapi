// src/modules/audit/audit.dto.ts
import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsArray,
  IsInt,
  Min,
  IsIn,
  ValidateNested,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NodeType, NodeStrategy } from './enums';

// ==================== 流程模板 ====================

export class CreateFlowDto {
  @ApiProperty({ description: '流程模板名称', example: '请假审批流程' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: '流程模板描述' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateFlowDto extends CreateFlowDto {
  @ApiProperty({ description: '流程模板ID' })
  @IsNotEmpty()
  @IsString()
  id: string;
}

// ==================== 节点模板 ====================

export class CreateNodeDto {
  @ApiProperty({ description: '所属流程模板ID' })
  @IsNotEmpty()
  @IsString()
  flowId: string;

  @ApiProperty({ description: '节点名称', example: '部门主管审核' })
  @IsNotEmpty()
  @IsString()
  nodeName: string;

  @ApiProperty({
    description: '节点顺序（从 1 开始，值越小越靠前）',
    example: 1,
  })
  @IsNotEmpty()
  @IsInt()
  @Min(1)
  nodeOrder: number;

  @ApiProperty({
    description: '节点类型',
    enum: NodeType,
    example: NodeType.APPROVE,
  })
  @IsIn([NodeType.START, NodeType.APPROVE, NodeType.TRANSFER, NodeType.END])
  nodeType: NodeType;

  @ApiProperty({
    description: '通过策略：ANY-任一人通过 / ALL-全部通过',
    enum: NodeStrategy,
    example: NodeStrategy.ANY,
  })
  @IsIn([NodeStrategy.ANY, NodeStrategy.ALL])
  strategy: NodeStrategy;

  @ApiPropertyOptional({
    description: '需审核人数量（仅 strategy=ALL 时生效）',
    example: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  approverCount?: number;
}

export class UpdateNodeDto {
  @ApiProperty({ description: '节点模板ID' })
  @IsNotEmpty()
  @IsString()
  id: string;

  @ApiPropertyOptional({ description: '节点名称', example: '部门主管审核' })
  @IsOptional()
  @IsString()
  nodeName?: string;

  @ApiPropertyOptional({ description: '节点顺序', example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  nodeOrder?: number;

  @ApiPropertyOptional({ description: '节点类型', enum: NodeType })
  @IsOptional()
  @IsIn([NodeType.APPROVE, NodeType.TRANSFER])
  nodeType?: NodeType;

  @ApiPropertyOptional({
    description: '通过策略：ANY-任一人通过 / ALL-全部通过',
    enum: NodeStrategy,
  })
  @IsOptional()
  @IsIn([NodeStrategy.ANY, NodeStrategy.ALL])
  strategy?: NodeStrategy;
}

export class SortNodeDto {
  @ApiProperty({
    description: '排序后的节点ID数组（按期望顺序排列）',
    type: [String],
    example: ['node_1', 'node_2'],
  })
  @IsArray()
  @IsString({ each: true })
  nodeIds: string[];
}

// ==================== 审核实例 ====================

export class NodeApproverDto {
  @ApiProperty({ description: '节点模板ID' })
  @IsNotEmpty()
  @IsString()
  nodeTemplateId: string;

  @ApiProperty({
    description: '该节点的审批人用户ID列表',
    type: [String],
    example: ['user_1', 'user_2'],
  })
  @IsNotEmpty()
  @IsArray()
  @IsString({ each: true })
  userIds: string[];
}

export class CreateInstanceDto {
  @ApiProperty({ description: '流程模板ID' })
  @IsNotEmpty()
  @IsString()
  flowId: string;

  @ApiProperty({ description: '审批单标题', example: '张三的请假申请' })
  @IsNotEmpty()
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: '审批单内容' })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: '附件文件ID列表', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[];

  @ApiPropertyOptional({ description: '备注说明' })
  @IsOptional()
  @IsString()
  remark?: string;

  @ApiProperty({
    description: '各节点审批人配置',
    type: () => [NodeApproverDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NodeApproverDto)
  nodeApprovers: NodeApproverDto[];
}

export class SubmitDraftDto {
  @ApiProperty({ description: '审核实例ID' })
  @IsNotEmpty()
  @IsString()
  instanceId: string;

  @ApiProperty({
    description: '各节点审批人配置',
    type: () => [NodeApproverDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NodeApproverDto)
  nodeApprovers: NodeApproverDto[];
}

/** 重新提交（撤回后编辑再提交）：所有字段可选，缺省沿用原实例数据 */
export class ResubmitDto {
  /** 前端表单会带 flowId（与发起提交共用数据构造），此处接收但不使用，仍以旧实例 flowId 为准 */
  @ApiPropertyOptional({
    description: '流程模板ID（接收但不使用，以旧实例为准）',
  })
  @IsOptional()
  @IsString()
  flowId?: string;

  @ApiPropertyOptional({ description: '审批单标题' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: '审批单内容' })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: '附件文件ID列表', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[];

  @ApiPropertyOptional({ description: '备注说明' })
  @IsOptional()
  @IsString()
  remark?: string;

  @ApiPropertyOptional({
    description: '各节点审批人配置',
    type: () => [NodeApproverDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NodeApproverDto)
  nodeApprovers?: NodeApproverDto[];
}

export class AuditActionDto {
  @ApiProperty({ description: '审核实例ID' })
  @IsNotEmpty()
  @IsString()
  instanceId: string;

  @ApiProperty({ description: '审核结果：1-通过, 2-驳回', enum: [1, 2] })
  @IsIn([1, 2])
  status: 1 | 2; // 1-通过, 2-驳回

  @ApiPropertyOptional({ description: '审核意见' })
  @IsOptional()
  @IsString()
  comment?: string;

  @ApiPropertyOptional({ description: '附件文件ID列表', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[];
}

export class WithdrawDto {
  @ApiProperty({ description: '审核实例ID' })
  @IsNotEmpty()
  @IsString()
  instanceId: string;

  @ApiPropertyOptional({ description: '撤回原因' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class QueryInstanceDto {
  @ApiPropertyOptional({ description: '流程模板ID（精确过滤）' })
  @IsOptional()
  @IsString()
  flowId?: string;

  @ApiPropertyOptional({
    description:
      '审核状态：0草稿 1待审核 2审核中 3已通过 4已驳回 5已撤回 6已废弃 7已撤销',
    example: 1,
  })
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  status?: number;

  @ApiPropertyOptional({ description: '页码（默认 1）', example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ description: '每页条数（默认 10）', example: 10 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  pageSize?: number = 10;
}
