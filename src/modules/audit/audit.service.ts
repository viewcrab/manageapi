// src/modules/audit/audit.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { AuditFlow } from './entities/audit-flow.entity';
import { AuditNodeTemplate } from './entities/audit-node-template.entity';
import { AuditInstance } from './entities/audit-instance.entity';
import { AuditNodeInstance } from './entities/audit-node-instance.entity';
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
import { AuditStatus, NodeType, NodeStrategy, NotificationType } from './enums';
import { getTimeInt } from '@app/utils';
import { NotificationService } from './services/notification.service';
import { AuditRepository } from './audit.repository';

/**
 * 审核服务：流程/节点模板管理 + 审核实例状态机 + 查询接口。
 * 数据访问全部下沉到 AuditRepository；状态机事务经 repository.transaction()
 * 回调中的 EntityManager 调用事务内数据操作，通知副作用仍留在本服务。
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    // ✅ Repository 模式：数据访问全部下沉到 AuditRepository
    private readonly auditRepository: AuditRepository,
    private readonly notificationService: NotificationService,
  ) {}

  // ==================== 建表（幂等，与 websocket 模块 ensureGroupTables 同模式） ====================

  ensureAuditTables(): Promise<void> {
    return this.auditRepository.ensureAuditTables();
  }

  // ==================== 流程模板管理 ====================

  createFlow(dto: CreateFlowDto, userId: string): Promise<AuditFlow> {
    return this.auditRepository.createFlowTx(dto, userId);
  }

  async updateFlow(dto: UpdateFlowDto): Promise<AuditFlow> {
    const flow = await this.auditRepository.findFlowById(dto.id);
    if (!flow) throw new NotFoundException('流程模板不存在');

    Object.assign(flow, {
      name: dto.name,
      description: dto.description,
      updateTime: getTimeInt(),
    });
    return this.auditRepository.saveFlow(flow);
  }

  async deleteFlow(id: string): Promise<void> {
    const flow = await this.auditRepository.findFlowById(id);
    if (!flow) throw new NotFoundException('流程模板不存在');
    if (flow.isSystem === 'Y') {
      throw new BadRequestException('系统模板不可删除');
    }

    // 检查是否有正在使用的实例
    const usingInstance =
      await this.auditRepository.findActiveInstanceByFlow(id);
    if (usingInstance) {
      throw new BadRequestException('该模板有正在审核中的实例，不可删除');
    }

    flow.enabled = 'N';
    await this.auditRepository.saveFlow(flow);
  }

  getFlowList(): Promise<AuditFlow[]> {
    return this.auditRepository.findEnabledFlows();
  }

  async getFlowDetail(id: string): Promise<any> {
    const flow = await this.auditRepository.findFlowByIdEnabled(id);
    if (!flow) throw new NotFoundException('流程模板不存在');

    const nodes = await this.auditRepository.findNodeTemplatesByFlow(id);
    return { flow, nodes };
  }

  // ==================== 节点模板管理 ====================

  async createNode(dto: CreateNodeDto): Promise<AuditNodeTemplate> {
    // 校验流程存在
    const flow = await this.auditRepository.findFlowByIdEnabled(dto.flowId);
    if (!flow) throw new NotFoundException('流程模板不存在');

    // 开始节点和结束节点只能各有一个
    if (dto.nodeType === NodeType.START || dto.nodeType === NodeType.END) {
      const existing = await this.auditRepository.findNodeTemplateByType(
        dto.flowId,
        dto.nodeType,
      );
      if (existing) {
        throw new BadRequestException(
          `该流程已存在${dto.nodeType === NodeType.START ? '开始' : '结束'}节点`,
        );
      }
    }

    return this.auditRepository.createNodeTx(dto);
  }

  async updateNode(dto: UpdateNodeDto): Promise<AuditNodeTemplate> {
    const node = await this.auditRepository.findNodeTemplateByIdEnabled(dto.id);
    if (!node) throw new NotFoundException('节点不存在');
    if (node.nodeType === NodeType.START || node.nodeType === NodeType.END) {
      throw new BadRequestException('开始节点和结束节点不可修改');
    }

    return this.auditRepository.updateNodeTx(dto, node);
  }

  async deleteNode(id: string): Promise<void> {
    const node = await this.auditRepository.findNodeTemplateByIdEnabled(id);
    if (!node) throw new NotFoundException('节点不存在');
    if (node.nodeType === NodeType.START || node.nodeType === NodeType.END) {
      throw new BadRequestException('开始节点和结束节点不可删除');
    }

    await this.auditRepository.deleteNodeTx(node);
  }

  async sortNodes(dto: SortNodeDto): Promise<void> {
    for (let i = 0; i < dto.nodeIds.length; i++) {
      await this.auditRepository.updateNodeTemplateOrder(dto.nodeIds[i], i + 1);
    }
  }

  getNodesByFlowId(flowId: string): Promise<AuditNodeTemplate[]> {
    return this.auditRepository.findNodeTemplatesByFlow(flowId);
  }

  // ==================== 审核实例管理 ====================

  // 1. 保存草稿
  async saveDraft(
    dto: CreateInstanceDto,
    applicantId: string,
  ): Promise<AuditInstance> {
    // 校验模板
    const flow = await this.auditRepository.findFlowByIdEnabled(dto.flowId);
    if (!flow) throw new NotFoundException('审核模板不存在或已禁用');

    const instance = this.auditRepository.createInstance({
      flowId: dto.flowId,
      title: dto.title,
      content: dto.content,
      attachments: dto.attachments,
      remark: dto.remark,
      applicantId: applicantId,
      status: AuditStatus.DRAFT,
      isLatest: 'Y',
      createTime: getTimeInt(),
      updateTime: getTimeInt(),
    });
    return this.auditRepository.saveInstance(instance);
  }

  // 2. 提交草稿
  async submitDraft(
    dto: SubmitDraftDto,
    userId: string,
  ): Promise<AuditInstance> {
    const instance = await this.auditRepository.findInstanceById(
      dto.instanceId,
    );
    if (!instance) throw new NotFoundException('审核不存在');
    if (instance.applicantId !== userId) {
      throw new ForbiddenException('只有发起人可以提交');
    }
    if (instance.status !== AuditStatus.DRAFT) {
      throw new BadRequestException('只有草稿状态可以提交');
    }

    // 获取模板节点
    const nodeTemplates = await this.auditRepository.findNodeTemplatesByFlow(
      instance.flowId,
    );

    const approveNodes = nodeTemplates.filter(
      (n) => n.nodeType === NodeType.APPROVE,
    );
    if (!approveNodes.length) {
      throw new BadRequestException('该模板未配置审核节点');
    }

    // 校验所有审核节点都已选择审核人
    const selectedNodeIds = dto.nodeApprovers.map((n) => n.nodeTemplateId);
    const missingNodes = approveNodes.filter(
      (n) => !selectedNodeIds.includes(n.id),
    );
    if (missingNodes.length) {
      throw new BadRequestException(
        `请为节点"${missingNodes[0].nodeName}"选择审核人`,
      );
    }

    // 校验审核人不能是自己
    for (const node of dto.nodeApprovers) {
      const nodeTemplate = nodeTemplates.find(
        (n) => n.id === node.nodeTemplateId,
      );
      if (!nodeTemplate) continue;

      // 不能选择自己
      if (node.userIds.includes(userId)) {
        throw new BadRequestException(
          `节点"${nodeTemplate.nodeName}"不能选择自己作为审核人`,
        );
      }

      // 去重
      const uniqueIds = new Set(node.userIds);
      if (uniqueIds.size !== node.userIds.length) {
        throw new BadRequestException(
          `节点"${nodeTemplate.nodeName}"存在重复选择的审核人`,
        );
      }
    }

    const submittedAt = getTimeInt();

    return this.auditRepository.transaction(async (manager) => {
      // 更新实例状态
      instance.status = AuditStatus.PENDING;
      instance.submittedAt = submittedAt;
      instance.updateTime = submittedAt;
      await this.auditRepository.saveEntityByManager(manager, instance);

      // 创建节点实例
      let startNodeInstance: AuditNodeInstance | null = null;
      let endNodeInstance: AuditNodeInstance | null = null;
      for (const nodeTemplate of nodeTemplates) {
        // 开始节点不参与审核：提交即视为已进入并完成
        const isStart = nodeTemplate.nodeType === NodeType.START;
        const nodeInstance = this.auditRepository.createNodeInstanceByManager(
          manager,
          {
            instanceId: instance.id,
            nodeTemplateId: nodeTemplate.id,
            nodeName: nodeTemplate.nodeName,
            nodeOrder: nodeTemplate.nodeOrder,
            nodeType: nodeTemplate.nodeType,
            strategy: nodeTemplate.strategy,
            status: isStart ? 2 : 0,
            enteredAt: isStart ? submittedAt : undefined,
            completedAt: isStart ? submittedAt : undefined,
            createTime: submittedAt,
            updateTime: submittedAt,
          },
        );
        const savedNodeInstance =
          await this.auditRepository.saveEntityByManager(
            manager,
            nodeInstance,
          );

        if (nodeTemplate.nodeType === NodeType.START) {
          startNodeInstance = savedNodeInstance;
        } else if (nodeTemplate.nodeType === NodeType.END) {
          endNodeInstance = savedNodeInstance;
        }

        // 如果是审核节点，创建审核人记录
        if (nodeTemplate.nodeType === NodeType.APPROVE) {
          const approverDto = dto.nodeApprovers.find(
            (a) => a.nodeTemplateId === nodeTemplate.id,
          );
          if (approverDto && approverDto.userIds.length) {
            for (const approverUserId of approverDto.userIds) {
              const approver = this.auditRepository.createApproverByManager(
                manager,
                {
                  nodeInstanceId: savedNodeInstance.id,
                  instanceId: instance.id,
                  userId: approverUserId,
                  selectedBy: instance.applicantId,
                  status: 0,
                  createTime: getTimeInt(),
                },
              );
              await this.auditRepository.saveEntityByManager(manager, approver);
            }
          }
        }
      }

      // 记录起止节点实例 ID（结束节点在上一节点完成后由 advanceToNextNode 补完成）
      if (startNodeInstance) {
        instance.startNodeId = startNodeInstance.id;
      }
      if (endNodeInstance) {
        instance.endNodeId = endNodeInstance.id;
      }
      await this.auditRepository.saveEntityByManager(manager, instance);

      // 查找第一个审核节点（上面已校验 approveNodes 非空）
      const firstApproveNode = approveNodes[0];
      const firstNodeInstance =
        await this.auditRepository.findNodeInstanceByTemplateByManager(
          manager,
          instance.id,
          firstApproveNode.id,
        );

      if (firstNodeInstance) {
        instance.currentNodeId = firstNodeInstance.id;
        instance.currentNodeOrder = firstNodeInstance.nodeOrder;
        await this.auditRepository.saveEntityByManager(manager, instance);

        // 进入第一个审核节点
        await this.enterNode(instance.id, firstNodeInstance.id, manager);
      }

      return instance;
    });
  }

  // 3. 进入节点
  private async enterNode(
    instanceId: string,
    nodeInstanceId: string,
    manager: any,
  ): Promise<void> {
    const nodeInstance = await this.auditRepository.findNodeInstanceByManager(
      manager,
      nodeInstanceId,
    );
    if (!nodeInstance) throw new NotFoundException('节点实例不存在');

    const instance = await this.auditRepository.findInstanceByManager(
      manager,
      instanceId,
    );
    if (!instance) throw new NotFoundException('审核实例不存在');

    // 结束节点不参与审核：上一节点完成即流程结束，无需进入等待审核
    if (nodeInstance.nodeType === NodeType.END) {
      await this.completeInstance(instance, nodeInstance, manager);
      return;
    }

    // 更新节点状态为审核中
    nodeInstance.status = 1;
    nodeInstance.enteredAt = getTimeInt();
    await this.auditRepository.saveEntityByManager(manager, nodeInstance);

    // 更新实例状态
    instance.status = AuditStatus.IN_PROGRESS;
    instance.currentNodeId = nodeInstance.id;
    instance.currentNodeOrder = nodeInstance.nodeOrder;
    await this.auditRepository.saveEntityByManager(manager, instance);

    // 如果是转发节点，自动通过
    if (nodeInstance.nodeType === NodeType.TRANSFER) {
      await this.autoPassTransfer(instanceId, nodeInstance.id, manager);
      return;
    }

    // 如果是审核节点，通知审核人
    if (nodeInstance.nodeType === NodeType.APPROVE) {
      const approvers =
        await this.auditRepository.findApproversByNodeInstanceByManager(
          manager,
          nodeInstance.id,
          0,
        );

      for (const approver of approvers) {
        await this.notificationService.sendNotification({
          receiverId: approver.userId,
          type: NotificationType.TO_AUDIT,
          title: '新的审核任务',
          content: `您有新的审核任务："${instance.title}"`,
          instanceId: instance.id,
          nodeInstanceId: nodeInstance.id,
        });
      }
    }
  }

  // 4. 转发节点自动通过
  private async autoPassTransfer(
    instanceId: string,
    nodeInstanceId: string,
    manager: any,
  ): Promise<void> {
    const nodeInstance = await this.auditRepository.findNodeInstanceByManager(
      manager,
      nodeInstanceId,
    );
    if (!nodeInstance) return;

    // 标记节点完成
    nodeInstance.status = 2;
    nodeInstance.completedAt = getTimeInt();
    await this.auditRepository.saveEntityByManager(manager, nodeInstance);

    // 通知查看人
    const approvers =
      await this.auditRepository.findApproversByNodeInstanceByManager(
        manager,
        nodeInstance.id,
      );
    const instance = await this.auditRepository.findInstanceByManager(
      manager,
      instanceId,
    );
    if (!instance) return;

    for (const approver of approvers) {
      await this.notificationService.sendNotification({
        receiverId: approver.userId,
        type: NotificationType.TO_VIEW,
        title: '审核转发通知',
        content: `${instance.applicantId}转发了审核"${instance.title}"给您查看`,
        instanceId: instance.id,
        nodeInstanceId: nodeInstance.id,
      });
    }

    // 进入下一个节点
    await this.advanceToNextNode(instanceId, manager);
  }

  // 5. 推进到下一个节点
  private async advanceToNextNode(
    instanceId: string,
    manager: any,
  ): Promise<void> {
    const instance = await this.auditRepository.findInstanceByManager(
      manager,
      instanceId,
    );
    if (!instance) return;

    // 获取所有节点实例
    const allNodes = await this.auditRepository.findNodeInstancesByManager(
      manager,
      instanceId,
    );

    const currentNode = allNodes.find((n) => n.id === instance.currentNodeId);
    if (!currentNode) return;

    // 查找下一个节点
    const nextNode = allNodes.find((n) => n.nodeOrder > currentNode.nodeOrder);
    if (!nextNode) {
      // 没有下一个节点（模板无结束节点）→ 审核完成
      await this.completeInstance(instance, null, manager);
      return;
    }

    // 进入下一个节点（结束节点会在 enterNode 中直接完成整个流程）
    await this.enterNode(instanceId, nextNode.id, manager);
  }

  // 5.1 流程完成：结束节点直接置为已完成（不等待审核），实例置为已通过
  private async completeInstance(
    instance: AuditInstance,
    endNodeInstance: AuditNodeInstance | null,
    manager: any,
  ): Promise<void> {
    const now = getTimeInt();

    if (endNodeInstance) {
      endNodeInstance.status = 2;
      endNodeInstance.enteredAt = now;
      endNodeInstance.completedAt = now;
      await this.auditRepository.saveEntityByManager(manager, endNodeInstance);
      instance.currentNodeId = endNodeInstance.id;
      instance.currentNodeOrder = endNodeInstance.nodeOrder;
      instance.endNodeId = endNodeInstance.id;
    }

    instance.status = AuditStatus.APPROVED;
    instance.updateTime = now;
    await this.auditRepository.saveEntityByManager(manager, instance);

    // 通知发起人
    await this.notificationService.sendNotification({
      receiverId: instance.applicantId,
      type: NotificationType.FINISHED,
      title: '审核完成',
      content: `您发起的"${instance.title}"已全部通过`,
      instanceId: instance.id,
    });
  }

  // 6. 审核操作
  async audit(dto: AuditActionDto, approverId: string): Promise<void> {
    const instance = await this.auditRepository.findInstanceById(
      dto.instanceId,
    );
    if (!instance) throw new NotFoundException('审核不存在');
    if (instance.status === AuditStatus.APPROVED) {
      throw new BadRequestException('该审核已通过');
    }
    if (instance.status === AuditStatus.REJECTED) {
      throw new BadRequestException('该审核已驳回');
    }
    if (instance.status === AuditStatus.WITHDRAWN) {
      throw new BadRequestException('该审核已撤回');
    }
    if (instance.status === AuditStatus.ABANDONED) {
      throw new BadRequestException('该审核已废弃');
    }
    if (instance.status === AuditStatus.DRAFT) {
      throw new BadRequestException('草稿状态不可审核');
    }

    // 查找当前节点
    const currentNode = await this.auditRepository.findCurrentNodeInstance(
      instance.id,
      instance.currentNodeId,
    );
    if (!currentNode) throw new NotFoundException('当前节点不存在');

    // 校验审核人权限
    const approverRecord = await this.auditRepository.findApproverByNodeAndUser(
      currentNode.id,
      approverId,
    );
    if (!approverRecord) {
      throw new ForbiddenException('您不是该节点审核人');
    }
    if (approverRecord.status !== 0) {
      throw new BadRequestException('您已审核过该节点');
    }

    // 驳回时校验备注必填
    if (dto.status === 2 && !dto.comment?.trim()) {
      throw new BadRequestException('驳回时必须填写驳回原因');
    }

    await this.auditRepository.transaction(async (manager) => {
      // 保存审核记录
      approverRecord.status = dto.status;
      approverRecord.comment =
        dto.status === 1 ? dto.comment || '通过' : (dto.comment ?? '');
      approverRecord.attachments = dto.attachments || [];
      approverRecord.auditTime = getTimeInt();
      await this.auditRepository.saveEntityByManager(manager, approverRecord);

      // 驳回 → 结束
      if (dto.status === 2) {
        instance.status = AuditStatus.REJECTED;
        instance.updateTime = getTimeInt();
        await this.auditRepository.saveEntityByManager(manager, instance);

        await this.notificationService.sendNotification({
          receiverId: instance.applicantId,
          type: NotificationType.REJECTED,
          title: '审核被驳回',
          content: `您发起的"${instance.title}"已被驳回`,
          instanceId: instance.id,
        });
        return;
      }

      // 检查节点是否通过
      const allApprovers =
        await this.auditRepository.findApproversByNodeInstanceByManager(
          manager,
          currentNode.id,
        );
      const total = allApprovers.length;
      const approved = allApprovers.filter((a) => a.status === 1).length;

      let isPassed = false;
      if (currentNode.strategy === NodeStrategy.ANY) {
        isPassed = approved >= 1;
      } else {
        isPassed = approved >= total;
      }

      if (!isPassed) {
        return;
      }

      // 节点通过
      currentNode.status = 2;
      currentNode.completedAt = getTimeInt();
      await this.auditRepository.saveEntityByManager(manager, currentNode);

      // 推进到下一个节点
      await this.advanceToNextNode(instance.id, manager);
    });
  }

  // 7. 撤回
  async withdraw(
    dto: WithdrawDto,
    userId: string,
  ): Promise<{ historyId: string }> {
    const instance = await this.auditRepository.findInstanceById(
      dto.instanceId,
    );
    if (!instance) throw new NotFoundException('审核不存在');

    if (instance.applicantId !== userId) {
      throw new ForbiddenException('只有发起人可以撤回');
    }

    if (
      instance.status !== AuditStatus.PENDING &&
      instance.status !== AuditStatus.IN_PROGRESS
    ) {
      throw new BadRequestException('当前状态不可撤回');
    }

    // 检查当前节点是否有审核记录
    const currentNode = await this.auditRepository.findCurrentNodeInstance(
      instance.id,
      instance.currentNodeId,
    );
    if (currentNode) {
      const records = await this.auditRepository.findApproversByNodeInstance(
        currentNode.id,
      );
      const hasAudit = records.some((r) => r.status !== 0);
      if (hasAudit) {
        throw new BadRequestException('当前节点已有审核记录，无法撤回');
      }
    }

    return this.auditRepository.withdrawTx(instance, dto, userId);
  }

  // 8. 废弃
  async abandon(instanceId: string, userId: string): Promise<void> {
    const instance = await this.auditRepository.findInstanceById(instanceId);
    if (!instance) throw new NotFoundException('审核不存在');

    if (instance.applicantId !== userId) {
      throw new ForbiddenException('只有发起人可以废弃');
    }

    if (
      instance.status !== AuditStatus.DRAFT &&
      instance.status !== AuditStatus.WITHDRAWN
    ) {
      throw new BadRequestException('只有草稿或已撤回状态可以废弃');
    }

    instance.status = AuditStatus.ABANDONED;
    instance.abandonedAt = getTimeInt();
    instance.updateTime = getTimeInt();
    await this.auditRepository.saveInstance(instance);
  }

  // 9. 重新提交（从已撤回状态）
  async resubmit(
    instanceId: string,
    userId: string,
    dto?: ResubmitDto,
  ): Promise<AuditInstance> {
    const oldInstance = await this.auditRepository.findInstanceById(instanceId);
    if (!oldInstance) throw new NotFoundException('审核不存在');

    if (oldInstance.applicantId !== userId) {
      throw new ForbiddenException('只有发起人可以重新提交');
    }

    if (oldInstance.status !== AuditStatus.WITHDRAWN) {
      throw new BadRequestException('只有已撤回状态可以重新提交');
    }

    // 获取模板节点
    const nodeTemplates = await this.auditRepository.findNodeTemplatesByFlow(
      oldInstance.flowId,
    );

    const approveNodes = nodeTemplates.filter(
      (n) => n.nodeType === NodeType.APPROVE,
    );
    if (!approveNodes.length) {
      throw new BadRequestException('该模板未配置审核节点');
    }

    // 重新提交时若重新选择了审核人，做与发起提交一致的校验
    if (dto?.nodeApprovers) {
      const selectedNodeIds = dto.nodeApprovers.map((n) => n.nodeTemplateId);
      const missingNodes = approveNodes.filter(
        (n) => !selectedNodeIds.includes(n.id),
      );
      if (missingNodes.length) {
        throw new BadRequestException(
          `请为节点"${missingNodes[0].nodeName}"选择审核人`,
        );
      }
      for (const node of dto.nodeApprovers) {
        const nodeTemplate = approveNodes.find(
          (n) => n.id === node.nodeTemplateId,
        );
        if (!nodeTemplate) continue;
        if (node.userIds.includes(userId)) {
          throw new BadRequestException(
            `节点"${nodeTemplate.nodeName}"不能选择自己作为审核人`,
          );
        }
        if (new Set(node.userIds).size !== node.userIds.length) {
          throw new BadRequestException(
            `节点"${nodeTemplate.nodeName}"存在重复选择的审核人`,
          );
        }
      }
    }

    return this.auditRepository.transaction(async (manager) => {
      // 旧版本审核人快照（nodeTemplateId -> userIds），未重新选择时沿用
      const oldNodeInstances =
        await this.auditRepository.findNodeInstancesByManager(
          manager,
          oldInstance.id,
        );
      const oldApproversByTemplate: Record<string, string[]> = {};
      for (const oldNode of oldNodeInstances) {
        if (oldNode.nodeType !== NodeType.APPROVE) continue;
        const oldApprovers =
          await this.auditRepository.findApproversByNodeInstanceByManager(
            manager,
            oldNode.id,
          );
        oldApproversByTemplate[oldNode.nodeTemplateId] = oldApprovers.map(
          (a) => a.userId,
        );
      }

      // 创建新实例（版本号+1），标题/内容/附件/备注支持重新编辑
      const submittedAt = getTimeInt();
      const newInstance = this.auditRepository.createInstanceByManager(
        manager,
        {
          flowId: oldInstance.flowId,
          parentInstanceId: oldInstance.id,
          instanceVersion: oldInstance.instanceVersion + 1,
          title: dto?.title ?? oldInstance.title,
          content: dto?.content ?? oldInstance.content,
          attachments: dto?.attachments ?? oldInstance.attachments,
          remark: dto?.remark ?? oldInstance.remark,
          applicantId: userId,
          status: AuditStatus.PENDING,
          isLatest: 'Y',
          submittedAt,
          createTime: submittedAt,
          updateTime: submittedAt,
        },
      );
      const savedInstance = await this.auditRepository.saveEntityByManager(
        manager,
        newInstance,
      );

      // 按模板重建节点实例（与发起提交一致）；审核人优先用重新选择的，否则沿用旧版
      let startNodeInstance: AuditNodeInstance | null = null;
      let endNodeInstance: AuditNodeInstance | null = null;
      for (const nodeTemplate of nodeTemplates) {
        // 开始节点不参与审核：提交即视为已进入并完成
        const isStart = nodeTemplate.nodeType === NodeType.START;
        const newNode = this.auditRepository.createNodeInstanceByManager(
          manager,
          {
            instanceId: savedInstance.id,
            nodeTemplateId: nodeTemplate.id,
            nodeName: nodeTemplate.nodeName,
            nodeOrder: nodeTemplate.nodeOrder,
            nodeType: nodeTemplate.nodeType,
            strategy: nodeTemplate.strategy,
            status: isStart ? 2 : 0,
            enteredAt: isStart ? submittedAt : undefined,
            completedAt: isStart ? submittedAt : undefined,
            createTime: submittedAt,
            updateTime: submittedAt,
          },
        );
        const savedNode = await this.auditRepository.saveEntityByManager(
          manager,
          newNode,
        );

        if (nodeTemplate.nodeType === NodeType.START) {
          startNodeInstance = savedNode;
        } else if (nodeTemplate.nodeType === NodeType.END) {
          endNodeInstance = savedNode;
        }

        if (nodeTemplate.nodeType === NodeType.APPROVE) {
          const approverUserIds = dto?.nodeApprovers
            ? dto.nodeApprovers.find(
                (a) => a.nodeTemplateId === nodeTemplate.id,
              )?.userIds || []
            : oldApproversByTemplate[nodeTemplate.id] || [];
          for (const approverUserId of approverUserIds) {
            const newApprover = this.auditRepository.createApproverByManager(
              manager,
              {
                nodeInstanceId: savedNode.id,
                instanceId: savedInstance.id,
                userId: approverUserId,
                selectedBy: userId,
                status: 0,
                createTime: getTimeInt(),
              },
            );
            await this.auditRepository.saveEntityByManager(
              manager,
              newApprover,
            );
          }
        }
      }

      // 记录起止节点实例 ID（结束节点在上一节点完成后由 advanceToNextNode 补完成）
      if (startNodeInstance) {
        savedInstance.startNodeId = startNodeInstance.id;
      }
      if (endNodeInstance) {
        savedInstance.endNodeId = endNodeInstance.id;
      }
      await this.auditRepository.saveEntityByManager(manager, savedInstance);

      // 更新撤回历史
      await this.auditRepository.updateWithdrawHistoryByManager(
        manager,
        oldInstance.id,
        {
          parentInstanceId: savedInstance.id,
          resubmitAt: getTimeInt(),
        },
      );

      // 标记旧实例为已撤销，并让出「当前版本」标记（新版本已置 isLatest='Y'）
      oldInstance.status = AuditStatus.REVOKED;
      oldInstance.isLatest = 'N';
      oldInstance.updateTime = getTimeInt();
      await this.auditRepository.saveEntityByManager(manager, oldInstance);

      // 进入第一个审核节点（与发起提交一致，跳过 START/END）
      const firstApproveNode = approveNodes[0];
      const firstNode =
        await this.auditRepository.findNodeInstanceByTemplateByManager(
          manager,
          savedInstance.id,
          firstApproveNode.id,
        );
      if (firstNode) {
        savedInstance.currentNodeId = firstNode.id;
        savedInstance.currentNodeOrder = firstNode.nodeOrder;
        await this.auditRepository.saveEntityByManager(manager, savedInstance);
        await this.enterNode(savedInstance.id, firstNode.id, manager);
      }

      return savedInstance;
    });
  }

  // ==================== 查询接口 ====================

  async getInstanceDetail(instanceId: string, userId: string): Promise<any> {
    const instance = await this.auditRepository.findInstanceById(instanceId);
    if (!instance) throw new NotFoundException('审核不存在');

    // 已废弃的只有发起人可以查看
    if (
      instance.status === AuditStatus.ABANDONED &&
      instance.applicantId !== userId
    ) {
      throw new ForbiddenException('该审核已废弃');
    }

    // 权限校验：发起人、审核人、转发接收人
    const isApplicant = instance.applicantId === userId;
    const isApprover = await this.auditRepository.findApproverByInstanceAndUser(
      instanceId,
      userId,
    );
    const isViewer = await this.auditRepository.findViewNotification(
      instanceId,
      userId,
    );

    if (!isApplicant && !isApprover && !isViewer) {
      throw new ForbiddenException('您没有权限查看该审核');
    }

    // 获取节点路径
    const nodeInstances =
      await this.auditRepository.findNodeInstancesByInstance(instanceId);

    // 获取审核记录
    const approvers =
      await this.auditRepository.findApproversByInstance(instanceId);

    // 补充审核人姓名（user.id 混存 nanoid/UUID，统一在 user 表取用户信息）
    const approverUserIds = [...new Set(approvers.map((a) => a.userId))];
    const userRows = await this.auditRepository.findUsersByIds(approverUserIds);
    const userMap = new Map(userRows.map((u: any) => [u.id, u]));
    const approverList = approvers.map((a) => ({
      ...a,
      name: userMap.get(a.userId)?.name || '',
      nickname: userMap.get(a.userId)?.nickname || '',
      userCode: userMap.get(a.userId)?.user_code || '',
      avatar: userMap.get(a.userId)?.avatar || '',
    }));

    // 获取版本历史
    const versions = await this.getInstanceVersions(instanceId);

    // 当前节点上该用户的审核人记录：精确判断是否可审核（须为当前节点审核人且未审核过，
    // 与 audit() 的校验一致，避免「我已审核」等场景误显示审核按钮）
    const currentApprover = isApprover
      ? await this.auditRepository.findApproverByNodeAndUser(
          instance.currentNodeId,
          userId,
        )
      : null;

    return {
      instance,
      nodePath: nodeInstances,
      approvers: approverList,
      versions,
      permissions: {
        canAudit:
          !!currentApprover &&
          currentApprover.status === 0 &&
          instance.status === AuditStatus.IN_PROGRESS,
        canWithdraw:
          isApplicant &&
          [AuditStatus.PENDING, AuditStatus.IN_PROGRESS].includes(
            instance.status,
          ),
        canAbandon:
          isApplicant &&
          [AuditStatus.DRAFT, AuditStatus.WITHDRAWN].includes(instance.status),
        canResubmit: isApplicant && instance.status === AuditStatus.WITHDRAWN,
        canEdit: isApplicant && instance.status === AuditStatus.DRAFT,
      },
    };
  }

  async getInstanceVersions(instanceId: string): Promise<any[]> {
    // 找到根实例
    let root = await this.auditRepository.findInstanceById(instanceId);
    if (!root) return [];

    while (root.parentInstanceId) {
      const parent = await this.auditRepository.findInstanceById(
        root.parentInstanceId,
      );
      if (!parent) break;
      root = parent;
    }

    // 查询所有版本
    const versions = await this.auditRepository.findInstanceVersionsByRoot(
      root.id,
    );

    // 获取每个版本的撤回历史
    const result: any[] = [];
    for (const v of versions) {
      const history = await this.auditRepository.findWithdrawHistoryByInstance(
        v.id,
      );
      result.push({
        ...v,
        withdrawHistory: history,
        isCurrent: v.isLatest === 'Y',
      });
    }

    return result;
  }

  async getMyInstances(userId: string, query: QueryInstanceDto) {
    const { page = 1, pageSize = 10, status, flowId } = query;

    const [list, total] = await this.auditRepository.queryMyInstances(
      userId,
      { status, flowId },
      page,
      pageSize,
    );

    // 补全发起人姓名、当前节点名称（前端列显示名字而非 ID）
    return {
      list: await this.enrichCurrentNodeNames(
        await this.enrichApplicantNames(list),
      ),
      total,
      page,
      pageSize,
    };
  }

  async getPendingInstances(userId: string, query: QueryInstanceDto) {
    const { page = 1, pageSize = 10 } = query;

    // 查找用户待审核的节点
    const pendingApprovers =
      await this.auditRepository.findPendingApproversByUser(userId);

    if (!pendingApprovers.length) {
      return { list: [], total: 0, page, pageSize };
    }

    const nodeInstanceIds = pendingApprovers.map((a) => a.nodeInstanceId);

    // 找到这些节点对应的实例
    const [list, total] = await this.auditRepository.queryPendingInstances(
      nodeInstanceIds,
      page,
      pageSize,
    );

    // 补全发起人姓名、当前节点名称
    return {
      list: await this.enrichCurrentNodeNames(
        await this.enrichApplicantNames(list),
      ),
      total,
      page,
      pageSize,
    };
  }

  async getMyAuditedInstances(userId: string, query: QueryInstanceDto) {
    const { page = 1, pageSize = 10, status, flowId } = query;

    // 用户已审核的审核人记录（status != 0：1-通过, 2-驳回）
    const auditedApprovers =
      await this.auditRepository.findAuditedApproversByUser(userId);

    const instanceIds = [...new Set(auditedApprovers.map((a) => a.instanceId))];
    if (!instanceIds.length) {
      return { list: [], total: 0, page, pageSize };
    }

    // 只展示当前版本（isLatest='Y'）；已撤销的旧版本随 resubmit 置为 'N' 自然被过滤
    const [list, total] = await this.auditRepository.queryMyAuditedInstances(
      instanceIds,
      { status, flowId },
      page,
      pageSize,
    );

    // 补全发起人姓名、当前节点名称
    return {
      list: await this.enrichCurrentNodeNames(
        await this.enrichApplicantNames(list),
      ),
      total,
      page,
      pageSize,
    };
  }

  /** 为实例列表补全发起人姓名（列表接口的 applicantId 是裸 ID，前端需要显示 name/nickname） */
  private async enrichApplicantNames<T extends { applicantId: string }>(
    list: T[],
  ): Promise<T[]> {
    if (!list.length) return list;
    const applicantIds = [...new Set(list.map((i) => i.applicantId))];
    const userRows = await this.auditRepository.findUsersByIds(applicantIds);
    const userMap = new Map(userRows.map((u: any) => [u.id, u]));
    return list.map((i) => ({
      ...i,
      applicantName: userMap.get(i.applicantId)?.name || '',
      applicantNickname: userMap.get(i.applicantId)?.nickname || '',
      applicantUserCode: userMap.get(i.applicantId)?.user_code || '',
      applicantAvatar: userMap.get(i.applicantId)?.avatar || '',
    }));
  }

  /** 为实例列表补全当前节点名称（currentNodeId 是节点实例 ID，需要回查 audit_node_instance 取 node_name） */
  private async enrichCurrentNodeNames<T extends { currentNodeId?: string }>(
    list: T[],
  ): Promise<T[]> {
    if (!list.length) return list;
    const nodeIds = [
      ...new Set(
        list
          .map((i) => i.currentNodeId)
          .filter((id): id is string => !!id),
      ),
    ];
    if (!nodeIds.length) return list;
    const nodeRows = await this.auditRepository.findNodeNamesByIds(nodeIds);
    const nodeMap = new Map(nodeRows.map((n: any) => [n.id, n]));
    return list.map((i) => ({
      ...i,
      currentNodeName: nodeMap.get(i.currentNodeId)?.node_name || '',
    }));
  }

  getMyDrafts(userId: string): Promise<AuditInstance[]> {
    return this.auditRepository.findMyDrafts(userId);
  }
}
