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
import { NodeType, NodeStrategy } from './enums';

// ==================== 流程模板 ====================

export class CreateFlowDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateFlowDto extends CreateFlowDto {
  @IsNotEmpty()
  @IsString()
  id: string;
}

// ==================== 节点模板 ====================

export class CreateNodeDto {
  @IsNotEmpty()
  @IsString()
  flowId: string;

  @IsNotEmpty()
  @IsString()
  nodeName: string;

  @IsNotEmpty()
  @IsInt()
  @Min(1)
  nodeOrder: number;

  @IsIn([NodeType.START, NodeType.APPROVE, NodeType.TRANSFER, NodeType.END])
  nodeType: NodeType;

  @IsIn([NodeStrategy.ANY, NodeStrategy.ALL])
  strategy: NodeStrategy;

  @IsOptional()
  @IsInt()
  @Min(0)
  approverCount?: number;
}

export class UpdateNodeDto {
  @IsNotEmpty()
  @IsString()
  id: string;

  @IsOptional()
  @IsString()
  nodeName?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  nodeOrder?: number;

  @IsOptional()
  @IsIn([NodeType.APPROVE, NodeType.TRANSFER])
  nodeType?: NodeType;

  @IsOptional()
  @IsIn([NodeStrategy.ANY, NodeStrategy.ALL])
  strategy?: NodeStrategy;
}

export class SortNodeDto {
  @IsArray()
  @IsString({ each: true })
  nodeIds: string[];
}

// ==================== 审核实例 ====================

export class NodeApproverDto {
  @IsNotEmpty()
  @IsString()
  nodeTemplateId: string;

  @IsNotEmpty()
  @IsArray()
  @IsString({ each: true })
  userIds: string[];
}

export class CreateInstanceDto {
  @IsNotEmpty()
  @IsString()
  flowId: string;

  @IsNotEmpty()
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[];

  @IsOptional()
  @IsString()
  remark?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NodeApproverDto)
  nodeApprovers: NodeApproverDto[];
}

export class SubmitDraftDto {
  @IsNotEmpty()
  @IsString()
  instanceId: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NodeApproverDto)
  nodeApprovers: NodeApproverDto[];
}

/** 重新提交（撤回后编辑再提交）：所有字段可选，缺省沿用原实例数据 */
export class ResubmitDto {
  /** 前端表单会带 flowId（与发起提交共用数据构造），此处接收但不使用，仍以旧实例 flowId 为准 */
  @IsOptional()
  @IsString()
  flowId?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[];

  @IsOptional()
  @IsString()
  remark?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NodeApproverDto)
  nodeApprovers?: NodeApproverDto[];
}

export class AuditActionDto {
  @IsNotEmpty()
  @IsString()
  instanceId: string;

  @IsIn([1, 2])
  status: 1 | 2; // 1-通过, 2-驳回

  @IsOptional()
  @IsString()
  comment?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[];
}

export class WithdrawDto {
  @IsNotEmpty()
  @IsString()
  instanceId: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class QueryInstanceDto {
  @IsOptional()
  @IsString()
  flowId?: string;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  status?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  pageSize?: number = 10;
}