// src/modules/audit/audit.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, In } from 'typeorm';
import { AuditFlow } from './entities/audit-flow.entity';
import { AuditNodeTemplate } from './entities/audit-node-template.entity';
import { AuditInstance } from './entities/audit-instance.entity';
import { AuditNodeInstance } from './entities/audit-node-instance.entity';
import { AuditNodeApprover } from './entities/audit-node-approver.entity';
import { AuditWithdrawHistory } from './entities/audit-withdraw-history.entity';
import { AuditNotification } from './entities/audit-notification.entity';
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
  NodeApproverDto,
} from './audit.dto';
import {
  AuditStatus,
  NodeType,
  NodeStrategy,
  NotificationType,
} from './enums';
import { getTimeInt } from '@app/utils';
import { NotificationService } from './services/notification.service';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectRepository(AuditFlow)
    private flowRepo: Repository<AuditFlow>,
    @InjectRepository(AuditNodeTemplate)
    private nodeTemplateRepo: Repository<AuditNodeTemplate>,
    @InjectRepository(AuditInstance)
    private instanceRepo: Repository<AuditInstance>,
    @InjectRepository(AuditNodeInstance)
    private nodeInstanceRepo: Repository<AuditNodeInstance>,
    @InjectRepository(AuditNodeApprover)
    private approverRepo: Repository<AuditNodeApprover>,
    @InjectRepository(AuditWithdrawHistory)
    private withdrawHistoryRepo: Repository<AuditWithdrawHistory>,
    @InjectRepository(AuditNotification)
    private notificationRepo: Repository<AuditNotification>,
    private dataSource: DataSource,
    private notificationService: NotificationService,
  ) {}

  // ==================== 流程模板管理 ====================

  async createFlow(dto: CreateFlowDto, userId: string): Promise<AuditFlow> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. 创建流程
      const flow = queryRunner.manager.create(AuditFlow, {
        name: dto.name,
        description: dto.description,
        createUser: userId,
        createTime: getTimeInt(),
        updateTime: getTimeInt(),
      });
      const savedFlow = await queryRunner.manager.save(flow);

      // 2. 自动创建开始节点
      const startNode = queryRunner.manager.create(AuditNodeTemplate, {
        flowId: savedFlow.id,
        nodeName: '开始',
        nodeOrder: 0,
        nodeType: NodeType.START,
        strategy: NodeStrategy.ANY,
        approverCount: 0,
        createTime: getTimeInt(),
        updateTime: getTimeInt(),
      });
      await queryRunner.manager.save(startNode);

      // 3. 自动创建结束节点
      const endNode = queryRunner.manager.create(AuditNodeTemplate, {
        flowId: savedFlow.id,
        nodeName: '结束',
        nodeOrder: 999,
        nodeType: NodeType.END,
        strategy: NodeStrategy.ANY,
        approverCount: 0,
        createTime: getTimeInt(),
        updateTime: getTimeInt(),
      });
      await queryRunner.manager.save(endNode);

      await queryRunner.commitTransaction();
      return savedFlow;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async updateFlow(dto: UpdateFlowDto): Promise<AuditFlow> {
    const flow = await this.flowRepo.findOneBy({ id: dto.id });
    if (!flow) throw new NotFoundException('流程模板不存在');

    Object.assign(flow, {
      name: dto.name,
      description: dto.description,
      updateTime: getTimeInt(),
    });
    return this.flowRepo.save(flow);
  }

  async deleteFlow(id: string): Promise<void> {
    const flow = await this.flowRepo.findOneBy({ id });
    if (!flow) throw new NotFoundException('流程模板不存在');
    if (flow.isSystem === 'Y') {
      throw new BadRequestException('系统模板不可删除');
    }

    // 检查是否有正在使用的实例
    const usingInstance = await this.instanceRepo.findOne({
      where: { flowId: id, status: In([AuditStatus.PENDING, AuditStatus.IN_PROGRESS]) },
    });
    if (usingInstance) {
      throw new BadRequestException('该模板有正在审核中的实例，不可删除');
    }

    flow.enabled = 'N';
    await this.flowRepo.save(flow);
  }

  async getFlowList(): Promise<AuditFlow[]> {
    return this.flowRepo.find({
      where: { enabled: 'Y' },
      order: { createTime: 'DESC' },
    });
  }

  async getFlowDetail(id: string): Promise<any> {
    const flow = await this.flowRepo.findOneBy({ id, enabled: 'Y' });
    if (!flow) throw new NotFoundException('流程模板不存在');

    const nodes = await this.nodeTemplateRepo.find({
      where: { flowId: id, enabled: 'Y' },
      order: { nodeOrder: 'ASC' },
    });

    return { flow, nodes };
  }

  // ==================== 节点模板管理 ====================

  async createNode(dto: CreateNodeDto): Promise<AuditNodeTemplate> {
    // 校验流程存在
    const flow = await this.flowRepo.findOneBy({ id: dto.flowId, enabled: 'Y' });
    if (!flow) throw new NotFoundException('流程模板不存在');

    // 开始节点和结束节点只能各有一个
    if (dto.nodeType === NodeType.START || dto.nodeType === NodeType.END) {
      const existing = await this.nodeTemplateRepo.findOne({
        where: { flowId: dto.flowId, nodeType: dto.nodeType, enabled: 'Y' },
      });
      if (existing) {
        throw new BadRequestException(`该流程已存在${dto.nodeType === NodeType.START ? '开始' : '结束'}节点`);
      }
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 调整节点顺序
      await queryRunner.manager
        .createQueryBuilder()
        .update(AuditNodeTemplate)
        .set({ nodeOrder: () => 'node_order + 1' })
        .where('flow_id = :flowId AND node_order >= :order AND enabled = :enabled', {
          flowId: dto.flowId,
          order: dto.nodeOrder,
          enabled: 'Y',
        })
        .execute();

      const node = queryRunner.manager.create(AuditNodeTemplate, {
        ...dto,
        createTime: getTimeInt(),
        updateTime: getTimeInt(),
      });
      const savedNode = await queryRunner.manager.save(node);

      await queryRunner.commitTransaction();
      return savedNode;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async updateNode(dto: UpdateNodeDto): Promise<AuditNodeTemplate> {
    const node = await this.nodeTemplateRepo.findOneBy({ id: dto.id, enabled: 'Y' });
    if (!node) throw new NotFoundException('节点不存在');
    if (node.nodeType === NodeType.START || node.nodeType === NodeType.END) {
      throw new BadRequestException('开始节点和结束节点不可修改');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 如果修改了顺序，调整其他节点
      if (dto.nodeOrder !== undefined && dto.nodeOrder !== node.nodeOrder) {
        // 先移除当前节点
        await queryRunner.manager
          .createQueryBuilder()
          .update(AuditNodeTemplate)
          .set({ nodeOrder: () => 'node_order - 1' })
          .where('flow_id = :flowId AND node_order > :oldOrder AND enabled = :enabled', {
            flowId: node.flowId,
            oldOrder: node.nodeOrder,
            enabled: 'Y',
          })
          .execute();

        // 再插入新位置
        await queryRunner.manager
          .createQueryBuilder()
          .update(AuditNodeTemplate)
          .set({ nodeOrder: () => 'node_order + 1' })
          .where('flow_id = :flowId AND node_order >= :newOrder AND enabled = :enabled', {
            flowId: node.flowId,
            newOrder: dto.nodeOrder,
            enabled: 'Y',
          })
          .execute();

        node.nodeOrder = dto.nodeOrder;
      }

      if (dto.nodeName) node.nodeName = dto.nodeName;
      if (dto.strategy) node.strategy = dto.strategy;
      if (dto.nodeType) node.nodeType = dto.nodeType;
      node.updateTime = getTimeInt();

      const savedNode = await queryRunner.manager.save(node);
      await queryRunner.commitTransaction();
      return savedNode;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async deleteNode(id: string): Promise<void> {
    const node = await this.nodeTemplateRepo.findOneBy({ id, enabled: 'Y' });
    if (!node) throw new NotFoundException('节点不存在');
    if (node.nodeType === NodeType.START || node.nodeType === NodeType.END) {
      throw new BadRequestException('开始节点和结束节点不可删除');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 软删除
      node.enabled = 'N';
      await queryRunner.manager.save(node);

      // 调整后续节点顺序
      await queryRunner.manager
        .createQueryBuilder()
        .update(AuditNodeTemplate)
        .set({ nodeOrder: () => 'node_order - 1' })
        .where('flow_id = :flowId AND node_order > :order AND enabled = :enabled', {
          flowId: node.flowId,
          order: node.nodeOrder,
          enabled: 'Y',
        })
        .execute();

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async sortNodes(dto: SortNodeDto): Promise<void> {
    for (let i = 0; i < dto.nodeIds.length; i++) {
      await this.nodeTemplateRepo.update(
        { id: dto.nodeIds[i] },
        { nodeOrder: i + 1, updateTime: getTimeInt() },
      );
    }
  }

  async getNodesByFlowId(flowId: string): Promise<AuditNodeTemplate[]> {
    return this.nodeTemplateRepo.find({
      where: { flowId, enabled: 'Y' },
      order: { nodeOrder: 'ASC' },
    });
  }

  // ==================== 审核实例管理 ====================

  // 1. 保存草稿
  async saveDraft(dto: CreateInstanceDto, applicantId: string): Promise<AuditInstance> {
    // 校验模板
    const flow = await this.flowRepo.findOneBy({ id: dto.flowId, enabled: 'Y' });
    if (!flow) throw new NotFoundException('审核模板不存在或已禁用');

    const instance = this.instanceRepo.create({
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
    return this.instanceRepo.save(instance);
  }

  // 2. 提交草稿
  async submitDraft(dto: SubmitDraftDto, userId: string): Promise<AuditInstance> {
    const instance = await this.instanceRepo.findOneBy({ id: dto.instanceId });
    if (!instance) throw new NotFoundException('审核不存在');
    if (instance.applicantId !== userId) {
      throw new ForbiddenException('只有发起人可以提交');
    }
    if (instance.status !== AuditStatus.DRAFT) {
      throw new BadRequestException('只有草稿状态可以提交');
    }

    // 获取模板节点
    const nodeTemplates = await this.nodeTemplateRepo.find({
      where: { flowId: instance.flowId, enabled: 'Y' },
      order: { nodeOrder: 'ASC' },
    });

    const approveNodes = nodeTemplates.filter(n => n.nodeType === NodeType.APPROVE);
    if (!approveNodes.length) {
      throw new BadRequestException('该模板未配置审核节点');
    }

    // 校验所有审核节点都已选择审核人
    const selectedNodeIds = dto.nodeApprovers.map(n => n.nodeTemplateId);
    const missingNodes = approveNodes.filter(n => !selectedNodeIds.includes(n.id));
    if (missingNodes.length) {
      throw new BadRequestException(`请为节点"${missingNodes[0].nodeName}"选择审核人`);
    }

    // 校验审核人不能是自己
    for (const node of dto.nodeApprovers) {
      const nodeTemplate = nodeTemplates.find(n => n.id === node.nodeTemplateId);
      if (!nodeTemplate) continue;

      // 不能选择自己
      if (node.userIds.includes(userId)) {
        throw new BadRequestException(`节点"${nodeTemplate.nodeName}"不能选择自己作为审核人`);
      }

      // 去重
      const uniqueIds = new Set(node.userIds);
      if (uniqueIds.size !== node.userIds.length) {
        throw new BadRequestException(`节点"${nodeTemplate.nodeName}"存在重复选择的审核人`);
      }
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 更新实例状态
      instance.status = AuditStatus.PENDING;
      instance.submittedAt = getTimeInt();
      instance.updateTime = getTimeInt();
      await queryRunner.manager.save(instance);

      // 创建节点实例
      for (const nodeTemplate of nodeTemplates) {
        const nodeInstance = queryRunner.manager.create(AuditNodeInstance, {
          instanceId: instance.id,
          nodeTemplateId: nodeTemplate.id,
          nodeName: nodeTemplate.nodeName,
          nodeOrder: nodeTemplate.nodeOrder,
          nodeType: nodeTemplate.nodeType,
          strategy: nodeTemplate.strategy,
          status: 0,
          createTime: getTimeInt(),
          updateTime: getTimeInt(),
        });
        await queryRunner.manager.save(nodeInstance);

        // 如果是审核节点，创建审核人记录
        if (nodeTemplate.nodeType === NodeType.APPROVE) {
          const approverDto = dto.nodeApprovers.find(
            a => a.nodeTemplateId === nodeTemplate.id,
          );
          if (approverDto && approverDto.userIds.length) {
            for (const userId of approverDto.userIds) {
              const approver = queryRunner.manager.create(AuditNodeApprover, {
                nodeInstanceId: nodeInstance.id,
                instanceId: instance.id,
                userId: userId,
                selectedBy: instance.applicantId,
                status: 0,
                createTime: getTimeInt(),
              });
              await queryRunner.manager.save(approver);
            }
          }
        }
      }

      // 查找第一个审核节点
      const firstApproveNode = nodeTemplates.find(n => n.nodeType === NodeType.APPROVE);
      const firstNodeInstance = await queryRunner.manager.findOne(AuditNodeInstance, {
        where: {
          instanceId: instance.id,
          nodeTemplateId: firstApproveNode.id,
        },
      });

      if (firstNodeInstance) {
        instance.currentNodeId = firstNodeInstance.id;
        instance.currentNodeOrder = firstNodeInstance.nodeOrder;
        instance.startNodeId = firstNodeInstance.id;
        await queryRunner.manager.save(instance);

        // 进入第一个审核节点
        await this.enterNode(instance.id, firstNodeInstance.id, queryRunner);
      }

      await queryRunner.commitTransaction();
      return instance;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // 3. 进入节点
  private async enterNode(
    instanceId: string,
    nodeInstanceId: string,
    queryRunner?: any,
  ): Promise<void> {
    const manager = queryRunner ? queryRunner.manager : this.dataSource.manager;

    const nodeInstance = await manager.findOne(AuditNodeInstance, {
      where: { id: nodeInstanceId },
    });
    if (!nodeInstance) throw new NotFoundException('节点实例不存在');

    const instance = await manager.findOne(AuditInstance, {
      where: { id: instanceId },
    });
    if (!instance) throw new NotFoundException('审核实例不存在');

    // 更新节点状态为审核中
    nodeInstance.status = 1;
    nodeInstance.enteredAt = getTimeInt();
    await manager.save(nodeInstance);

    // 更新实例状态
    instance.status = AuditStatus.IN_PROGRESS;
    instance.currentNodeId = nodeInstance.id;
    instance.currentNodeOrder = nodeInstance.nodeOrder;
    await manager.save(instance);

    // 如果是转发节点，自动通过
    if (nodeInstance.nodeType === NodeType.TRANSFER) {
      await this.autoPassTransfer(instanceId, nodeInstance.id, manager);
      return;
    }

    // 如果是审核节点，通知审核人
    if (nodeInstance.nodeType === NodeType.APPROVE) {
      const approvers = await manager.find(AuditNodeApprover, {
        where: { nodeInstanceId: nodeInstance.id, status: 0 },
      });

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
    const nodeInstance = await manager.findOne(AuditNodeInstance, {
      where: { id: nodeInstanceId },
    });
    if (!nodeInstance) return;

    // 标记节点完成
    nodeInstance.status = 2;
    nodeInstance.completedAt = getTimeInt();
    await manager.save(nodeInstance);

    // 通知查看人
    const approvers = await manager.find(AuditNodeApprover, {
      where: { nodeInstanceId: nodeInstance.id },
    });
    const instance = await manager.findOne(AuditInstance, {
      where: { id: instanceId },
    });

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
  private async advanceToNextNode(instanceId: string, manager: any): Promise<void> {
    const instance = await manager.findOne(AuditInstance, {
      where: { id: instanceId },
    });
    if (!instance) return;

    // 获取所有节点实例
    const allNodes = await manager.find(AuditNodeInstance, {
      where: { instanceId },
      order: { nodeOrder: 'ASC' },
    });

    const currentNode = allNodes.find(n => n.id === instance.currentNodeId);
    if (!currentNode) return;

    // 查找下一个节点
    const nextNode = allNodes.find(n => n.nodeOrder > currentNode.nodeOrder);
    if (!nextNode) {
      // 没有下一个节点 → 审核完成
      instance.status = AuditStatus.APPROVED;
      instance.updateTime = getTimeInt();
      await manager.save(instance);

      // 通知发起人
      await this.notificationService.sendNotification({
        receiverId: instance.applicantId,
        type: NotificationType.FINISHED,
        title: '审核完成',
        content: `您发起的"${instance.title}"已全部通过`,
        instanceId: instance.id,
      });
      return;
    }

    // 进入下一个节点
    await this.enterNode(instanceId, nextNode.id, manager);
  }

  // 6. 审核操作
  async audit(dto: AuditActionDto, approverId: string): Promise<void> {
    const instance = await this.instanceRepo.findOne({
      where: { id: dto.instanceId },
    });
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
    const currentNode = await this.nodeInstanceRepo.findOne({
      where: { instanceId: instance.id, id: instance.currentNodeId },
    });
    if (!currentNode) throw new NotFoundException('当前节点不存在');

    // 校验审核人权限
    const approverRecord = await this.approverRepo.findOne({
      where: {
        nodeInstanceId: currentNode.id,
        userId: approverId,
      },
    });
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

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 保存审核记录
      approverRecord.status = dto.status;
      approverRecord.comment = dto.status === 1 ? (dto.comment || '通过') : dto.comment;
      approverRecord.attachments = dto.attachments || [];
      approverRecord.auditTime = getTimeInt();
      await queryRunner.manager.save(approverRecord);

      // 驳回 → 结束
      if (dto.status === 2) {
        instance.status = AuditStatus.REJECTED;
        instance.updateTime = getTimeInt();
        await queryRunner.manager.save(instance);

        await this.notificationService.sendNotification({
          receiverId: instance.applicantId,
          type: NotificationType.REJECTED,
          title: '审核被驳回',
          content: `您发起的"${instance.title}"已被驳回`,
          instanceId: instance.id,
        });

        await queryRunner.commitTransaction();
        return;
      }

      // 检查节点是否通过
      const allApprovers = await queryRunner.manager.find(AuditNodeApprover, {
        where: { nodeInstanceId: currentNode.id },
      });
      const total = allApprovers.length;
      const approved = allApprovers.filter(a => a.status === 1).length;

      let isPassed = false;
      if (currentNode.strategy === NodeStrategy.ANY) {
        isPassed = approved >= 1;
      } else {
        isPassed = approved >= total;
      }

      if (!isPassed) {
        await queryRunner.commitTransaction();
        return;
      }

      // 节点通过
      currentNode.status = 2;
      currentNode.completedAt = getTimeInt();
      await queryRunner.manager.save(currentNode);

      // 推进到下一个节点
      await this.advanceToNextNode(instance.id, queryRunner.manager);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // 7. 撤回
  async withdraw(dto: WithdrawDto, userId: string): Promise<{ historyId: string }> {
    const instance = await this.instanceRepo.findOneBy({ id: dto.instanceId });
    if (!instance) throw new NotFoundException('审核不存在');

    if (instance.applicantId !== userId) {
      throw new ForbiddenException('只有发起人可以撤回');
    }

    if (instance.status !== AuditStatus.PENDING && instance.status !== AuditStatus.IN_PROGRESS) {
      throw new BadRequestException('当前状态不可撤回');
    }

    // 检查当前节点是否有审核记录
    const currentNode = await this.nodeInstanceRepo.findOne({
      where: { instanceId: instance.id, id: instance.currentNodeId },
    });
    if (currentNode) {
      const records = await this.approverRepo.find({
        where: { nodeInstanceId: currentNode.id },
      });
      const hasAudit = records.some(r => r.status !== 0);
      if (hasAudit) {
        throw new BadRequestException('当前节点已有审核记录，无法撤回');
      }
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 标记原实例为已撤回
      instance.status = AuditStatus.WITHDRAWN;
      instance.isLatest = 'N';
      instance.withdrawnAt = getTimeInt();
      instance.updateTime = getTimeInt();
      await queryRunner.manager.save(instance);

      // 记录撤回历史
      const history = queryRunner.manager.create(AuditWithdrawHistory, {
        instanceId: instance.id,
        applicantId: userId,
        reason: dto.reason,
        currentNodeAtWithdraw: instance.currentNodeId,
        withdrawnAt: getTimeInt(),
      });
      const savedHistory = await queryRunner.manager.save(history);

      await queryRunner.commitTransaction();
      return { historyId: savedHistory.id };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // 8. 废弃
  async abandon(instanceId: string, userId: string): Promise<void> {
    const instance = await this.instanceRepo.findOneBy({ id: instanceId });
    if (!instance) throw new NotFoundException('审核不存在');

    if (instance.applicantId !== userId) {
      throw new ForbiddenException('只有发起人可以废弃');
    }

    if (instance.status !== AuditStatus.DRAFT && instance.status !== AuditStatus.WITHDRAWN) {
      throw new BadRequestException('只有草稿或已撤回状态可以废弃');
    }

    instance.status = AuditStatus.ABANDONED;
    instance.abandonedAt = getTimeInt();
    instance.updateTime = getTimeInt();
    await this.instanceRepo.save(instance);
  }

  // 9. 重新提交（从已撤回状态）
  async resubmit(instanceId: string, userId: string): Promise<AuditInstance> {
    const oldInstance = await this.instanceRepo.findOneBy({ id: instanceId });
    if (!oldInstance) throw new NotFoundException('审核不存在');

    if (oldInstance.applicantId !== userId) {
      throw new ForbiddenException('只有发起人可以重新提交');
    }

    if (oldInstance.status !== AuditStatus.WITHDRAWN) {
      throw new BadRequestException('只有已撤回状态可以重新提交');
    }

    // 获取原模板节点
    const nodeTemplates = await this.nodeTemplateRepo.find({
      where: { flowId: oldInstance.flowId, enabled: 'Y' },
      order: { nodeOrder: 'ASC' },
    });

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 创建新实例（版本号+1）
      const newInstance = queryRunner.manager.create(AuditInstance, {
        flowId: oldInstance.flowId,
        parentInstanceId: oldInstance.id,
        instanceVersion: oldInstance.instanceVersion + 1,
        title: oldInstance.title,
        content: oldInstance.content,
        attachments: oldInstance.attachments,
        remark: oldInstance.remark,
        applicantId: userId,
        status: AuditStatus.PENDING,
        isLatest: 'Y',
        submittedAt: getTimeInt(),
        createTime: getTimeInt(),
        updateTime: getTimeInt(),
      });
      const savedInstance = await queryRunner.manager.save(newInstance);

      // 复制节点实例和审核人
      const oldNodeInstances = await queryRunner.manager.find(AuditNodeInstance, {
        where: { instanceId: oldInstance.id },
      });

      for (const oldNode of oldNodeInstances) {
        const newNode = queryRunner.manager.create(AuditNodeInstance, {
          instanceId: savedInstance.id,
          nodeTemplateId: oldNode.nodeTemplateId,
          nodeName: oldNode.nodeName,
          nodeOrder: oldNode.nodeOrder,
          nodeType: oldNode.nodeType,
          strategy: oldNode.strategy,
          status: 0,
          createTime: getTimeInt(),
          updateTime: getTimeInt(),
        });
        await queryRunner.manager.save(newNode);

        // 复制审核人
        const oldApprovers = await queryRunner.manager.find(AuditNodeApprover, {
          where: { nodeInstanceId: oldNode.id },
        });

        for (const oldApprover of oldApprovers) {
          const newApprover = queryRunner.manager.create(AuditNodeApprover, {
            nodeInstanceId: newNode.id,
            instanceId: savedInstance.id,
            userId: oldApprover.userId,
            selectedBy: oldApprover.selectedBy,
            status: 0,
            createTime: getTimeInt(),
          });
          await queryRunner.manager.save(newApprover);
        }
      }

      // 更新撤回历史
      await queryRunner.manager.update(
        AuditWithdrawHistory,
        { instanceId: oldInstance.id },
        {
          parentInstanceId: savedInstance.id,
          resubmitAt: getTimeInt(),
        },
      );

      // 标记旧实例为已撤销
      oldInstance.status = AuditStatus.REVOKED;
      oldInstance.updateTime = getTimeInt();
      await queryRunner.manager.save(oldInstance);

      // 进入第一个审核节点
      const firstNode = await queryRunner.manager.findOne(AuditNodeInstance, {
        where: { instanceId: savedInstance.id },
        order: { nodeOrder: 'ASC' },
      });
      if (firstNode) {
        savedInstance.currentNodeId = firstNode.id;
        savedInstance.currentNodeOrder = firstNode.nodeOrder;
        savedInstance.startNodeId = firstNode.id;
        await queryRunner.manager.save(savedInstance);
        await this.enterNode(savedInstance.id, firstNode.id, queryRunner);
      }

      await queryRunner.commitTransaction();
      return savedInstance;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // ==================== 查询接口 ====================

  async getInstanceDetail(instanceId: string, userId: string): Promise<any> {
    const instance = await this.instanceRepo.findOne({
      where: { id: instanceId },
    });
    if (!instance) throw new NotFoundException('审核不存在');

    // 已废弃的只有发起人可以查看
    if (instance.status === AuditStatus.ABANDONED && instance.applicantId !== userId) {
      throw new ForbiddenException('该审核已废弃');
    }

    // 权限校验：发起人、审核人、转发接收人
    const isApplicant = instance.applicantId === userId;
    const isApprover = await this.approverRepo.findOne({
      where: { instanceId, userId },
    });
    const isViewer = await this.notificationRepo.findOne({
      where: { instanceId, receiverId: userId, type: NotificationType.TO_VIEW },
    });

    if (!isApplicant && !isApprover && !isViewer) {
      throw new ForbiddenException('您没有权限查看该审核');
    }

    // 获取节点路径
    const nodeInstances = await this.nodeInstanceRepo.find({
      where: { instanceId },
      order: { nodeOrder: 'ASC' },
    });

    // 获取审核记录
    const approvers = await this.approverRepo.find({
      where: { instanceId },
    });

    // 获取版本历史
    const versions = await this.getInstanceVersions(instanceId);

    return {
      instance,
      nodePath: nodeInstances,
      approvers,
      versions,
      permissions: {
        canAudit: isApprover && instance.status === AuditStatus.IN_PROGRESS,
        canWithdraw: isApplicant && [AuditStatus.PENDING, AuditStatus.IN_PROGRESS].includes(instance.status),
        canAbandon: isApplicant && [AuditStatus.DRAFT, AuditStatus.WITHDRAWN].includes(instance.status),
        canResubmit: isApplicant && instance.status === AuditStatus.WITHDRAWN,
        canEdit: isApplicant && instance.status === AuditStatus.DRAFT,
      },
    };
  }

  async getInstanceVersions(instanceId: string): Promise<any[]> {
    // 找到根实例
    let root = await this.instanceRepo.findOneBy({ id: instanceId });
    if (!root) return [];

    while (root.parentInstanceId) {
      const parent = await this.instanceRepo.findOneBy({ id: root.parentInstanceId });
      if (!parent) break;
      root = parent;
    }

    // 查询所有版本
    const versions = await this.instanceRepo.find({
      where: [
        { id: root.id },
        { parentInstanceId: root.id },
      ],
      order: { instanceVersion: 'ASC' },
    });

    // 获取每个版本的撤回历史
    const result = [];
    for (const v of versions) {
      const history = await this.withdrawHistoryRepo.findOne({
        where: { instanceId: v.id },
      });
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

    const qb = this.instanceRepo
      .createQueryBuilder('i')
      .where('i.applicantId = :userId', { userId })
      .andWhere('i.status != :draft', { draft: AuditStatus.DRAFT })
      .andWhere('i.isLatest = :latest', { latest: 'Y' })
      .orderBy('i.createTime', 'DESC');

    if (status !== undefined) {
      qb.andWhere('i.status = :status', { status });
    }
    if (flowId) {
      qb.andWhere('i.flowId = :flowId', { flowId });
    }

    const [list, total] = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return { list, total, page, pageSize };
  }

  async getPendingInstances(userId: string, query: QueryInstanceDto) {
    const { page = 1, pageSize = 10 } = query;

    // 查找用户待审核的节点
    const pendingApprovers = await this.approverRepo.find({
      where: { userId, status: 0 },
    });

    if (!pendingApprovers.length) {
      return { list: [], total: 0, page, pageSize };
    }

    const nodeInstanceIds = pendingApprovers.map(a => a.nodeInstanceId);

    // 找到这些节点对应的实例
    const qb = this.instanceRepo
      .createQueryBuilder('i')
      .innerJoin(
        'audit_node_instance',
        'ni',
        'ni.instance_id = i.id AND ni.id IN (:...nodeInstanceIds)',
        { nodeInstanceIds },
      )
      .where('i.status = :status', { status: AuditStatus.IN_PROGRESS })
      .andWhere('i.isLatest = :latest', { latest: 'Y' })
      .orderBy('i.createTime', 'DESC');

    const [list, total] = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getMany();

    return { list, total, page, pageSize };
  }

  async getMyDrafts(userId: string): Promise<AuditInstance[]> {
    return this.instanceRepo.find({
      where: {
        applicantId: userId,
        status: AuditStatus.DRAFT,
        isLatest: 'Y',
      },
      order: { updateTime: 'DESC' },
    });
  }
}