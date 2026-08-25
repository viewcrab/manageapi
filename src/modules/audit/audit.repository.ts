// src/modules/audit/audit.repository.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  Repository,
  In,
  DeepPartial,
  EntityManager,
} from 'typeorm';
import { AuditFlow } from './entities/audit-flow.entity';
import { AuditNodeTemplate } from './entities/audit-node-template.entity';
import { AuditInstance } from './entities/audit-instance.entity';
import { AuditNodeInstance } from './entities/audit-node-instance.entity';
import { AuditNodeApprover } from './entities/audit-node-approver.entity';
import { AuditWithdrawHistory } from './entities/audit-withdraw-history.entity';
import { AuditNotification } from './entities/audit-notification.entity';
import {
  CreateFlowDto,
  CreateNodeDto,
  UpdateNodeDto,
  WithdrawDto,
} from './audit.dto';
import { AuditStatus, NodeType, NodeStrategy, NotificationType } from './enums';
import { getTimeInt } from '@app/utils';

/** 列表查询过滤条件（status / flowId 可选） */
export interface AuditInstanceListFilter {
  status?: number;
  flowId?: string;
}

/**
 * 审核仓储层：封装 7 个审核实体的数据访问、建表/改列（幂等）、
 * 跨表事务（建流程/建节点/改节点/删节点/撤回）与状态机用的事务内数据操作。
 * Service 只依赖本类，不再直接触碰 TypeORM Repository / DataSource。
 */
@Injectable()
export class AuditRepository {
  private readonly logger = new Logger(AuditRepository.name);

  constructor(
    @InjectRepository(AuditFlow)
    private readonly flowRepo: Repository<AuditFlow>,
    @InjectRepository(AuditNodeTemplate)
    private readonly nodeTemplateRepo: Repository<AuditNodeTemplate>,
    @InjectRepository(AuditInstance)
    private readonly instanceRepo: Repository<AuditInstance>,
    @InjectRepository(AuditNodeInstance)
    private readonly nodeInstanceRepo: Repository<AuditNodeInstance>,
    @InjectRepository(AuditNodeApprover)
    private readonly approverRepo: Repository<AuditNodeApprover>,
    @InjectRepository(AuditWithdrawHistory)
    private readonly withdrawHistoryRepo: Repository<AuditWithdrawHistory>,
    @InjectRepository(AuditNotification)
    private readonly notificationRepo: Repository<AuditNotification>,
    private readonly dataSource: DataSource,
  ) {}

  // ============================================================
  // 事务助手：数据协调方法内用 dataSource.transaction 自动提交/回滚
  // ============================================================

  transaction<T>(run: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(run);
  }

  // ============================================================
  // 建表 / 改列（幂等，不依赖 synchronize）
  // ============================================================

  async ensureAuditTables(): Promise<void> {
    const tables: Array<[string, string]> = [
      [
        'audit_flow',
        `CREATE TABLE IF NOT EXISTS \`audit_flow\` (
          \`id\` VARCHAR(16) NOT NULL,
          \`name\` VARCHAR(100) NOT NULL,
          \`description\` VARCHAR(255) NULL,
          \`is_system\` CHAR(1) NOT NULL DEFAULT 'N',
          \`enabled\` CHAR(1) NOT NULL DEFAULT 'Y',
          \`create_user\` VARCHAR(255) NULL,
          \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
          \`update_time\` INT UNSIGNED NOT NULL DEFAULT 0,
          PRIMARY KEY (\`id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
      ],
      [
        'audit_node_template',
        `CREATE TABLE IF NOT EXISTS \`audit_node_template\` (
          \`id\` VARCHAR(16) NOT NULL,
          \`flow_id\` VARCHAR(16) NOT NULL,
          \`node_name\` VARCHAR(100) NOT NULL,
          \`node_order\` INT NOT NULL,
          \`node_type\` VARCHAR(20) NOT NULL DEFAULT 'APPROVE',
          \`strategy\` VARCHAR(10) NOT NULL DEFAULT 'ANY',
          \`approver_count\` INT NOT NULL DEFAULT 0,
          \`enabled\` CHAR(1) NOT NULL DEFAULT 'Y',
          \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
          \`update_time\` INT UNSIGNED NOT NULL DEFAULT 0,
          PRIMARY KEY (\`id\`),
          KEY \`idx_flow\` (\`flow_id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
      ],
      [
        'audit_instance',
        `CREATE TABLE IF NOT EXISTS \`audit_instance\` (
          \`id\` VARCHAR(16) NOT NULL,
          \`flow_id\` VARCHAR(16) NOT NULL,
          \`parent_instance_id\` VARCHAR(16) NULL,
          \`instance_version\` INT NOT NULL DEFAULT 1,
          \`title\` VARCHAR(255) NOT NULL,
          \`content\` TEXT NULL,
          \`attachments\` JSON NULL,
          \`remark\` VARCHAR(500) NULL,
          \`applicant_id\` VARCHAR(255) NOT NULL,
          \`status\` TINYINT NOT NULL DEFAULT 0,
          \`current_node_id\` VARCHAR(16) NULL,
          \`current_node_order\` INT NOT NULL DEFAULT 1,
          \`start_node_id\` VARCHAR(16) NULL,
          \`end_node_id\` VARCHAR(16) NULL,
          \`is_latest\` CHAR(1) NOT NULL DEFAULT 'Y',
          \`submitted_at\` INT UNSIGNED NULL,
          \`withdrawn_at\` INT UNSIGNED NULL,
          \`abandoned_at\` INT UNSIGNED NULL,
          \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
          \`update_time\` INT UNSIGNED NOT NULL DEFAULT 0,
          PRIMARY KEY (\`id\`),
          KEY \`idx_flow\` (\`flow_id\`),
          KEY \`idx_applicant\` (\`applicant_id\`),
          KEY \`idx_latest\` (\`is_latest\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
      ],
      [
        'audit_node_instance',
        `CREATE TABLE IF NOT EXISTS \`audit_node_instance\` (
          \`id\` VARCHAR(16) NOT NULL,
          \`instance_id\` VARCHAR(16) NOT NULL,
          \`node_template_id\` VARCHAR(16) NOT NULL,
          \`node_name\` VARCHAR(100) NOT NULL,
          \`node_order\` INT NOT NULL,
          \`node_type\` VARCHAR(20) NOT NULL,
          \`strategy\` VARCHAR(10) NOT NULL,
          \`status\` TINYINT NOT NULL DEFAULT 0,
          \`entered_at\` INT UNSIGNED NULL,
          \`completed_at\` INT UNSIGNED NULL,
          \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
          \`update_time\` INT UNSIGNED NOT NULL DEFAULT 0,
          PRIMARY KEY (\`id\`),
          KEY \`idx_instance\` (\`instance_id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
      ],
      [
        'audit_node_approver',
        `CREATE TABLE IF NOT EXISTS \`audit_node_approver\` (
          \`id\` VARCHAR(16) NOT NULL,
          \`node_instance_id\` VARCHAR(16) NOT NULL,
          \`instance_id\` VARCHAR(16) NOT NULL,
          \`user_id\` VARCHAR(255) NOT NULL,
          \`selected_by\` VARCHAR(255) NOT NULL,
          \`status\` TINYINT NOT NULL DEFAULT 0,
          \`comment\` VARCHAR(500) NULL,
          \`attachments\` JSON NULL,
          \`audit_time\` INT UNSIGNED NULL,
          \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
          PRIMARY KEY (\`id\`),
          KEY \`idx_node_instance\` (\`node_instance_id\`),
          KEY \`idx_instance\` (\`instance_id\`),
          KEY \`idx_user\` (\`user_id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
      ],
      [
        'audit_withdraw_history',
        `CREATE TABLE IF NOT EXISTS \`audit_withdraw_history\` (
          \`id\` VARCHAR(16) NOT NULL,
          \`instance_id\` VARCHAR(16) NOT NULL,
          \`parent_instance_id\` VARCHAR(16) NULL,
          \`applicant_id\` VARCHAR(255) NOT NULL,
          \`reason\` VARCHAR(255) NULL,
          \`current_node_at_withdraw\` VARCHAR(16) NULL,
          \`withdrawn_at\` INT UNSIGNED NOT NULL DEFAULT 0,
          \`resubmit_at\` INT UNSIGNED NULL,
          PRIMARY KEY (\`id\`),
          KEY \`idx_instance\` (\`instance_id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
      ],
      [
        'audit_notification',
        `CREATE TABLE IF NOT EXISTS \`audit_notification\` (
          \`id\` VARCHAR(16) NOT NULL,
          \`instance_id\` VARCHAR(16) NOT NULL,
          \`node_instance_id\` VARCHAR(16) NULL,
          \`receiver_id\` VARCHAR(255) NOT NULL,
          \`type\` VARCHAR(20) NOT NULL,
          \`title\` VARCHAR(255) NOT NULL,
          \`content\` TEXT NULL,
          \`is_read\` CHAR(1) NOT NULL DEFAULT 'N',
          \`read_time\` INT UNSIGNED NULL,
          \`push_status\` TINYINT NOT NULL DEFAULT 0,
          \`push_time\` INT UNSIGNED NULL,
          \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
          PRIMARY KEY (\`id\`),
          KEY \`idx_receiver\` (\`receiver_id\`),
          KEY \`idx_instance\` (\`instance_id\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
      ],
    ];

    for (const [name, ddl] of tables) {
      try {
        await this.dataSource.query(ddl);
      } catch (error) {
        this.logger.warn(
          `创建审核表 ${name} 失败: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    // 已有表补宽：user.id 为 VARCHAR(255)（16 位 nanoid / 36 位 UUID 混存），
    // 引用用户 ID 的列需同宽，否则提交时插入 UUID 用户会 ER_DATA_TOO_LONG
    await this.ensureAuditUserIdColumnWidths();

    this.logger.log(
      'Ensured audit tables (audit_flow / audit_node_template / audit_instance / audit_node_instance / audit_node_approver / audit_withdraw_history / audit_notification)',
    );
  }

  /**
   * 幂等：将审核表中引用 user.id 的列统一扩宽为 VARCHAR(255)。
   * user 表主键为 VARCHAR(255)，现同时存有 16 位 nanoid 与 36 位 UUID，
   * 若审核列仍为 VARCHAR(16)，提交时对 UUID 用户会报 ER_DATA_TOO_LONG。
   */
  private async ensureAuditUserIdColumnWidths(): Promise<void> {
    const columns: Array<[string, string, string]> = [
      ['audit_flow', 'create_user', 'NULL'],
      ['audit_instance', 'applicant_id', 'NOT NULL'],
      ['audit_node_approver', 'user_id', 'NOT NULL'],
      ['audit_node_approver', 'selected_by', 'NOT NULL'],
      ['audit_withdraw_history', 'applicant_id', 'NOT NULL'],
      ['audit_notification', 'receiver_id', 'NOT NULL'],
    ];
    for (const [table, column, nullable] of columns) {
      try {
        const rows: any[] = await this.dataSource.query(
          `SELECT column_type FROM information_schema.columns
           WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
          [table, column],
        );
        if (rows.length && rows[0].column_type !== 'varchar(255)') {
          await this.dataSource.query(
            `ALTER TABLE \`${table}\` MODIFY COLUMN \`${column}\` VARCHAR(255) ${nullable}`,
          );
          this.logger.log(
            `[ensureAuditUserIdColumnWidths] ${table}.${column} -> VARCHAR(255)`,
          );
        }
      } catch (error) {
        this.logger.warn(
          `扩宽审核表列 ${table}.${column} 失败: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  // ============================================================
  // AuditFlow 流程模板
  // ============================================================

  findFlowById(id: string): Promise<AuditFlow | null> {
    return this.flowRepo.findOneBy({ id });
  }

  findFlowByIdEnabled(id: string): Promise<AuditFlow | null> {
    return this.flowRepo.findOneBy({ id, enabled: 'Y' });
  }

  findEnabledFlows(): Promise<AuditFlow[]> {
    return this.flowRepo.find({
      where: { enabled: 'Y' },
      order: { createTime: 'DESC' },
    });
  }

  saveFlow(flow: AuditFlow): Promise<AuditFlow> {
    return this.flowRepo.save(flow);
  }

  /** 流程下是否有正在审核中的实例（删除模板前检查） */
  findActiveInstanceByFlow(flowId: string): Promise<AuditInstance | null> {
    return this.instanceRepo.findOne({
      where: {
        flowId,
        status: In([AuditStatus.PENDING, AuditStatus.IN_PROGRESS]),
      },
    });
  }

  // ============================================================
  // AuditNodeTemplate 节点模板
  // ============================================================

  findNodeTemplateByType(
    flowId: string,
    nodeType: NodeType,
  ): Promise<AuditNodeTemplate | null> {
    return this.nodeTemplateRepo.findOne({
      where: { flowId, nodeType, enabled: 'Y' },
    });
  }

  findNodeTemplateByIdEnabled(id: string): Promise<AuditNodeTemplate | null> {
    return this.nodeTemplateRepo.findOneBy({ id, enabled: 'Y' });
  }

  /** 流程下启用的节点模板（node_order 升序） */
  findNodeTemplatesByFlow(flowId: string): Promise<AuditNodeTemplate[]> {
    return this.nodeTemplateRepo.find({
      where: { flowId, enabled: 'Y' },
      order: { nodeOrder: 'ASC' },
    });
  }

  /** 排序节点（sortNodes 逐个 update） */
  updateNodeTemplateOrder(id: string, nodeOrder: number) {
    return this.nodeTemplateRepo.update(
      { id },
      { nodeOrder, updateTime: getTimeInt() },
    );
  }

  // ============================================================
  // AuditInstance 审核实例
  // ============================================================

  findInstanceById(id: string): Promise<AuditInstance | null> {
    return this.instanceRepo.findOneBy({ id });
  }

  /** 根实例及其直属子版本（版本历史用） */
  findInstanceVersionsByRoot(rootId: string): Promise<AuditInstance[]> {
    return this.instanceRepo.find({
      where: [{ id: rootId }, { parentInstanceId: rootId }],
      order: { instanceVersion: 'ASC' },
    });
  }

  createInstance(partial: DeepPartial<AuditInstance>): AuditInstance {
    return this.instanceRepo.create(partial);
  }

  saveInstance(instance: AuditInstance): Promise<AuditInstance> {
    return this.instanceRepo.save(instance);
  }

  findMyDrafts(userId: string): Promise<AuditInstance[]> {
    return this.instanceRepo.find({
      where: {
        applicantId: userId,
        status: AuditStatus.DRAFT,
        isLatest: 'Y',
      },
      order: { updateTime: 'DESC' },
    });
  }

  /** 我发起的（分页，排除草稿，仅当前版本） */
  queryMyInstances(
    userId: string,
    filter: AuditInstanceListFilter,
    page: number,
    pageSize: number,
  ): Promise<[AuditInstance[], number]> {
    const qb = this.instanceRepo
      .createQueryBuilder('i')
      .where('i.applicantId = :userId', { userId })
      .andWhere('i.status != :draft', { draft: AuditStatus.DRAFT })
      .andWhere('i.isLatest = :latest', { latest: 'Y' })
      .orderBy('i.createTime', 'DESC');

    if (filter.status !== undefined) {
      qb.andWhere('i.status = :status', { status: filter.status });
    }
    if (filter.flowId) {
      qb.andWhere('i.flowId = :flowId', { flowId: filter.flowId });
    }

    return qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
  }

  /** 待我审核（分页，通过节点实例关联去重实例） */
  queryPendingInstances(
    nodeInstanceIds: string[],
    page: number,
    pageSize: number,
  ): Promise<[AuditInstance[], number]> {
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

    // 必须用 getManyAndCount()（返回 [数组, 总数]），
    // 误用 getMany() 会返回单个实例对象、total 变 undefined，前端 Table 崩溃
    return qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
  }

  /** 我已审核的（分页，仅当前版本） */
  queryMyAuditedInstances(
    instanceIds: string[],
    filter: AuditInstanceListFilter,
    page: number,
    pageSize: number,
  ): Promise<[AuditInstance[], number]> {
    const qb = this.instanceRepo
      .createQueryBuilder('i')
      .where('i.id IN (:...instanceIds)', { instanceIds })
      .andWhere('i.isLatest = :latest', { latest: 'Y' })
      .orderBy('i.createTime', 'DESC');

    if (filter.status !== undefined) {
      qb.andWhere('i.status = :status', { status: filter.status });
    }
    if (filter.flowId) {
      qb.andWhere('i.flowId = :flowId', { flowId: filter.flowId });
    }

    return qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
  }

  // ============================================================
  // AuditNodeInstance 节点实例
  // ============================================================

  findCurrentNodeInstance(
    instanceId: string,
    nodeInstanceId: string,
  ): Promise<AuditNodeInstance | null> {
    return this.nodeInstanceRepo.findOne({
      where: { instanceId, id: nodeInstanceId },
    });
  }

  /** 实例下全部节点实例（node_order 升序） */
  findNodeInstancesByInstance(
    instanceId: string,
  ): Promise<AuditNodeInstance[]> {
    return this.nodeInstanceRepo.find({
      where: { instanceId },
      order: { nodeOrder: 'ASC' },
    });
  }

  // ============================================================
  // AuditNodeApprover 审核人记录
  // ============================================================

  findApproverByNodeAndUser(
    nodeInstanceId: string,
    userId: string,
  ): Promise<AuditNodeApprover | null> {
    return this.approverRepo.findOne({ where: { nodeInstanceId, userId } });
  }

  findApproverByInstanceAndUser(
    instanceId: string,
    userId: string,
  ): Promise<AuditNodeApprover | null> {
    return this.approverRepo.findOne({ where: { instanceId, userId } });
  }

  findApproversByNodeInstance(
    nodeInstanceId: string,
  ): Promise<AuditNodeApprover[]> {
    return this.approverRepo.find({ where: { nodeInstanceId } });
  }

  findApproversByInstance(instanceId: string): Promise<AuditNodeApprover[]> {
    return this.approverRepo.find({ where: { instanceId } });
  }

  /** 用户待审核记录（status = 0） */
  findPendingApproversByUser(userId: string): Promise<AuditNodeApprover[]> {
    return this.approverRepo.find({ where: { userId, status: 0 } });
  }

  /** 用户已审核记录（1-通过, 2-驳回） */
  findAuditedApproversByUser(userId: string): Promise<AuditNodeApprover[]> {
    return this.approverRepo.find({ where: { userId, status: In([1, 2]) } });
  }

  // ============================================================
  // AuditWithdrawHistory / AuditNotification
  // ============================================================

  findWithdrawHistoryByInstance(
    instanceId: string,
  ): Promise<AuditWithdrawHistory | null> {
    return this.withdrawHistoryRepo.findOne({ where: { instanceId } });
  }

  /** 转发接收人标记：是否收到过 TO_VIEW 通知（权限校验用） */
  findViewNotification(
    instanceId: string,
    receiverId: string,
  ): Promise<AuditNotification | null> {
    return this.notificationRepo.findOne({
      where: { instanceId, receiverId, type: NotificationType.TO_VIEW },
    });
  }

  // ============================================================
  // 原始 SQL 查询（user / node 名字补全）
  // ============================================================

  async findUsersByIds(ids: string[]): Promise<any[]> {
    if (ids.length === 0) return [];
    return this.dataSource.query(
      `SELECT id, name, nickname, user_code, avatar FROM \`user\` WHERE id IN (?)`,
      [ids],
    );
  }

  async findNodeNamesByIds(ids: string[]): Promise<any[]> {
    if (ids.length === 0) return [];
    return this.dataSource.query(
      `SELECT id, node_name FROM \`audit_node_instance\` WHERE id IN (?)`,
      [ids],
    );
  }

  // ============================================================
  // 事务内数据操作（状态机：提交/审核/重新提交 / 流转助手）
  // 由 Service 在 transaction() 回调中传入 EntityManager 调用
  // ============================================================

  findInstanceByManager(
    manager: EntityManager,
    id: string,
  ): Promise<AuditInstance | null> {
    return manager.findOne(AuditInstance, { where: { id } });
  }

  findNodeInstanceByManager(
    manager: EntityManager,
    id: string,
  ): Promise<AuditNodeInstance | null> {
    return manager.findOne(AuditNodeInstance, { where: { id } });
  }

  findNodeInstancesByManager(
    manager: EntityManager,
    instanceId: string,
  ): Promise<AuditNodeInstance[]> {
    return manager.find(AuditNodeInstance, {
      where: { instanceId },
      order: { nodeOrder: 'ASC' },
    });
  }

  findNodeInstanceByTemplateByManager(
    manager: EntityManager,
    instanceId: string,
    nodeTemplateId: string,
  ): Promise<AuditNodeInstance | null> {
    return manager.findOne(AuditNodeInstance, {
      where: { instanceId, nodeTemplateId },
    });
  }

  findApproversByNodeInstanceByManager(
    manager: EntityManager,
    nodeInstanceId: string,
    status?: number,
  ): Promise<AuditNodeApprover[]> {
    return manager.find(AuditNodeApprover, {
      where:
        status === undefined ? { nodeInstanceId } : { nodeInstanceId, status },
    });
  }

  createInstanceByManager(
    manager: EntityManager,
    partial: DeepPartial<AuditInstance>,
  ): AuditInstance {
    return manager.create(AuditInstance, partial);
  }

  createNodeInstanceByManager(
    manager: EntityManager,
    partial: DeepPartial<AuditNodeInstance>,
  ): AuditNodeInstance {
    return manager.create(AuditNodeInstance, partial);
  }

  createApproverByManager(
    manager: EntityManager,
    partial: DeepPartial<AuditNodeApprover>,
  ): AuditNodeApprover {
    return manager.create(AuditNodeApprover, partial);
  }

  /** 事务内保存任意实体（manager.save 泛型封装） */
  saveEntityByManager<T extends object>(
    manager: EntityManager,
    entity: T,
  ): Promise<T> {
    return manager.save(entity);
  }

  updateWithdrawHistoryByManager(
    manager: EntityManager,
    instanceId: string,
    partial: DeepPartial<AuditWithdrawHistory>,
  ) {
    return manager.update(AuditWithdrawHistory, { instanceId }, partial);
  }

  // ============================================================
  // 跨表事务（纯数据协调，无通知副作用）
  // ============================================================

  /** 创建流程事务：流程 + 自动创建开始/结束节点 */
  createFlowTx(dto: CreateFlowDto, userId: string): Promise<AuditFlow> {
    return this.transaction(async (manager) => {
      const flow = manager.create(AuditFlow, {
        name: dto.name,
        description: dto.description,
        createUser: userId,
        createTime: getTimeInt(),
        updateTime: getTimeInt(),
      });
      const savedFlow = await manager.save(flow);

      const startNode = manager.create(AuditNodeTemplate, {
        flowId: savedFlow.id,
        nodeName: '开始',
        nodeOrder: 0,
        nodeType: NodeType.START,
        strategy: NodeStrategy.ANY,
        approverCount: 0,
        createTime: getTimeInt(),
        updateTime: getTimeInt(),
      });
      await manager.save(startNode);

      const endNode = manager.create(AuditNodeTemplate, {
        flowId: savedFlow.id,
        nodeName: '结束',
        nodeOrder: 999,
        nodeType: NodeType.END,
        strategy: NodeStrategy.ANY,
        approverCount: 0,
        createTime: getTimeInt(),
        updateTime: getTimeInt(),
      });
      await manager.save(endNode);

      return savedFlow;
    });
  }

  /** 创建节点事务：后续节点顺序 +1，再插入新节点 */
  createNodeTx(dto: CreateNodeDto): Promise<AuditNodeTemplate> {
    return this.transaction(async (manager) => {
      // 调整节点顺序
      await manager
        .createQueryBuilder()
        .update(AuditNodeTemplate)
        .set({ nodeOrder: () => 'node_order + 1' })
        .where(
          'flow_id = :flowId AND node_order >= :order AND enabled = :enabled',
          { flowId: dto.flowId, order: dto.nodeOrder, enabled: 'Y' },
        )
        .execute();

      const node = manager.create(AuditNodeTemplate, {
        ...dto,
        createTime: getTimeInt(),
        updateTime: getTimeInt(),
      });
      return manager.save(node);
    });
  }

  /** 更新节点事务：顺序变更时先移除再插入，最后保存节点 */
  updateNodeTx(
    dto: UpdateNodeDto,
    node: AuditNodeTemplate,
  ): Promise<AuditNodeTemplate> {
    return this.transaction(async (manager) => {
      if (dto.nodeOrder !== undefined && dto.nodeOrder !== node.nodeOrder) {
        // 先移除当前节点
        await manager
          .createQueryBuilder()
          .update(AuditNodeTemplate)
          .set({ nodeOrder: () => 'node_order - 1' })
          .where(
            'flow_id = :flowId AND node_order > :oldOrder AND enabled = :enabled',
            { flowId: node.flowId, oldOrder: node.nodeOrder, enabled: 'Y' },
          )
          .execute();

        // 再插入新位置
        await manager
          .createQueryBuilder()
          .update(AuditNodeTemplate)
          .set({ nodeOrder: () => 'node_order + 1' })
          .where(
            'flow_id = :flowId AND node_order >= :newOrder AND enabled = :enabled',
            { flowId: node.flowId, newOrder: dto.nodeOrder, enabled: 'Y' },
          )
          .execute();

        node.nodeOrder = dto.nodeOrder;
      }

      if (dto.nodeName) node.nodeName = dto.nodeName;
      if (dto.strategy) node.strategy = dto.strategy;
      if (dto.nodeType) node.nodeType = dto.nodeType;
      node.updateTime = getTimeInt();

      return manager.save(node);
    });
  }

  /** 删除节点事务：软删除 + 后续节点顺序 -1 */
  deleteNodeTx(node: AuditNodeTemplate): Promise<void> {
    return this.transaction(async (manager) => {
      node.enabled = 'N';
      await manager.save(node);

      await manager
        .createQueryBuilder()
        .update(AuditNodeTemplate)
        .set({ nodeOrder: () => 'node_order - 1' })
        .where(
          'flow_id = :flowId AND node_order > :order AND enabled = :enabled',
          { flowId: node.flowId, order: node.nodeOrder, enabled: 'Y' },
        )
        .execute();
    });
  }

  /** 撤回事务：原实例置为已撤回 + 记录撤回历史 */
  withdrawTx(
    instance: AuditInstance,
    dto: WithdrawDto,
    userId: string,
  ): Promise<{ historyId: string }> {
    return this.transaction(async (manager) => {
      // 不置 isLatest='N' —— 撤回时并未生成后继版本，被撤回实例仍是当前版本，
      // 置 N 会使其从「我发起的」（isLatest='Y'）列表中消失；置 N 的动作留给 resubmit。
      instance.status = AuditStatus.WITHDRAWN;
      instance.withdrawnAt = getTimeInt();
      instance.updateTime = getTimeInt();
      await manager.save(instance);

      const history = manager.create(AuditWithdrawHistory, {
        instanceId: instance.id,
        applicantId: userId,
        reason: dto.reason,
        currentNodeAtWithdraw: instance.currentNodeId,
        withdrawnAt: getTimeInt(),
      });
      const savedHistory = await manager.save(history);
      return { historyId: savedHistory.id };
    });
  }
}
