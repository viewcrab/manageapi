// modules/billing/billing.repository.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, DeepPartial } from 'typeorm';
import { Billing } from './billing.entity';
import { BillingCategory } from './entities/billing-category.entity';
import { QueryBillingDto, BillingSummaryDto } from './billing.dto';
import {
  BILLING_CATEGORY_SYSTEM_OWNER,
  BILLING_SUMMARY_GROUPS,
} from './billing.constants';

/**
 * 账单仓储层：封装 Billing 实体的数据访问（列表/汇总查询下沉，快码富化仍留在 Service）。
 */
@Injectable()
export class BillingRepository {
  constructor(
    @InjectRepository(Billing)
    private readonly repo: Repository<Billing>,
    @InjectRepository(BillingCategory)
    private readonly categoryRepo: Repository<BillingCategory>,
    private readonly dataSource: DataSource,
  ) {}

  private readonly logger = new Logger(BillingRepository.name);

  // ============================================================
  // 建表（幂等，不依赖 synchronize: false）
  // ============================================================

  /**
   * 建 billing_category 表并为 billing 补 billing_category_id 列。
   * MySQL 没有 ADD COLUMN IF NOT EXISTS，所以每个 ALTER 都先查 information_schema。
   */
  async ensureTables(): Promise<void> {
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS \`billing_category\` (
        \`id\` VARCHAR(16) NOT NULL COMMENT 'nanoid(16)',
        \`user_id\` VARCHAR(255) NULL COMMENT 'NULL = 系统公共分类',
        \`parent_id\` VARCHAR(16) NULL COMMENT 'NULL = 顶级',
        \`name\` VARCHAR(100) NOT NULL,
        \`path\` VARCHAR(255) NOT NULL DEFAULT '' COMMENT '/id/id，子树前缀查询用',
        \`icon\` VARCHAR(50) NULL,
        \`sort\` INT NOT NULL DEFAULT 0,
        \`enabled\` CHAR(1) NOT NULL DEFAULT 'Y' COMMENT 'Y=正常 N=软删除',
        \`owner_key\` VARCHAR(255) GENERATED ALWAYS AS (
          IF(\`enabled\` = 'Y', IFNULL(\`user_id\`,'${BILLING_CATEGORY_SYSTEM_OWNER}'), NULL)
        ) STORED
          COMMENT '仅用于唯一键：把 NULL 归一为哨兵值；软删行取 NULL 让出名字',
        \`create_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        \`update_time\` INT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_billing_category_owner_name\` (\`owner_key\`,\`name\`),
        KEY \`idx_billing_category_user\` (\`user_id\`),
        KEY \`idx_billing_category_parent\` (\`parent_id\`),
        KEY \`idx_billing_category_path\` (\`path\`),
        KEY \`idx_billing_category_name\` (\`name\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        COMMENT='账单分类（系统公共 + 用户私有，树形）'
    `);

    await this.ensureCategoryCollation();
    await this.ensureCategoryOwnerKey();
    await this.ensureBillingColumns();
  }

  /**
   * 幂等：把 billing_category 的排序规则对齐库默认值。
   *
   * 刻意不写 `COLLATE=utf8mb4_general_ci` —— 本库（MariaDB 12）默认是
   * `utf8mb4_uca1400_ai_ci`，billing / quick_code 都是这个。分类表要 JOIN 这两张表，
   * 排序规则不一致会直接报 `ER_CANT_AGGREGATE_2COLLATIONS: Illegal mix of collations`
   * （迁移脚本里 `qc.label = c.name` 就是这么炸的）。
   *
   * 这里显式校正一次，是为了兜住早期用 general_ci 建过表的库。
   */
  private async ensureCategoryCollation(): Promise<void> {
    const rows: Array<{ collation: string }> = await this.dataSource.query(
      `SELECT t.table_collation AS collation
         FROM information_schema.tables t
        WHERE t.table_schema = DATABASE() AND t.table_name = 'billing_category'`,
    );
    const current = rows[0]?.collation;
    if (!current) return;

    const [{ dbCollation }]: Array<{ dbCollation: string }> =
      await this.dataSource.query('SELECT @@collation_database AS dbCollation');
    if (!dbCollation || current === dbCollation) return;
    // 库名/排序规则名会拼进 DDL，格式不对就放弃（正常只可能是 [a-z0-9_]）
    if (!/^[a-z0-9_]+$/i.test(dbCollation)) return;

    await this.dataSource.query(
      `ALTER TABLE \`billing_category\` CONVERT TO CHARACTER SET utf8mb4 COLLATE ${dbCollation}`,
    );
    this.logger.log(
      `billing_category 排序规则已从 ${current} 校正为 ${dbCollation}`,
    );
  }

  /**
   * 幂等：billing_category.owner_key 生成列 + 唯一键（兼容早期建表遗漏）。
   *
   * ⚠️ 表达式里的 `enabled = 'Y'` 判断是**必须**的，不是优化：
   * 分类一律软删（历史账单还要靠 JOIN 解析出分类名），而唯一键 (owner_key, name)
   * 在软删后依然占着名字 —— 用户删掉「夜宵」就再也建不出「夜宵」，
   * 还会收到一句指向一个自己根本看不见的分类的「已存在同名分类」。
   * 让软删行的 owner_key 取 NULL 即可让位：MySQL/MariaDB 的唯一索引里
   * 多个 NULL 互不相同，软删行之间也不再互相冲突。
   */
  private async ensureCategoryOwnerKey(): Promise<void> {
    const desired = `IF(\`enabled\` = 'Y', IFNULL(\`user_id\`,'${BILLING_CATEGORY_SYSTEM_OWNER}'), NULL)`;

    if (!(await this.hasColumn('billing_category', 'owner_key'))) {
      await this.dataSource.query(
        `ALTER TABLE \`billing_category\`
          ADD COLUMN \`owner_key\` VARCHAR(255)
            GENERATED ALWAYS AS (${desired}) STORED
            COMMENT '仅用于唯一键：把 NULL 归一为哨兵值；软删行取 NULL 让出名字'`,
      );
    } else if (!(await this.ownerKeyHasEnabledGuard())) {
      // 早期版本的表达式没有 enabled 判断，软删行会一直占着名字，就地纠正
      await this.dataSource.query(
        `ALTER TABLE \`billing_category\`
          MODIFY COLUMN \`owner_key\` VARCHAR(255)
            GENERATED ALWAYS AS (${desired}) STORED
            COMMENT '仅用于唯一键：把 NULL 归一为哨兵值；软删行取 NULL 让出名字'`,
      );
      this.logger.log(
        'billing_category.owner_key 已补上 enabled 判断（软删行让出名称）',
      );
    }
    if (
      !(await this.hasIndex(
        'billing_category',
        'uq_billing_category_owner_name',
      ))
    ) {
      await this.dataSource.query(
        `ALTER TABLE \`billing_category\`
          ADD UNIQUE KEY \`uq_billing_category_owner_name\` (\`owner_key\`,\`name\`)`,
      );
    }
  }

  /** 生成列表达式里是否已含 enabled 判断（MariaDB/MySQL 的 generation_expression） */
  private async ownerKeyHasEnabledGuard(): Promise<boolean> {
    const rows: Array<{ expr: string | null }> = await this.dataSource.query(
      `SELECT generation_expression AS expr
         FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'billing_category'
          AND column_name = 'owner_key'`,
    );
    const expr = rows[0]?.expr;
    // 取不到表达式就不动它 —— 盲改一条未知 DDL 比留着旧行为更危险
    if (!expr) return true;
    return /enabled/i.test(expr);
  }

  /** 幂等：billing 补 billing_category_id 列与索引（含 user_id 索引） */
  private async ensureBillingColumns(): Promise<void> {
    if (!(await this.hasColumn('billing', 'billing_category_id'))) {
      await this.dataSource.query(
        `ALTER TABLE \`billing\`
          ADD COLUMN \`billing_category_id\` VARCHAR(16) NULL DEFAULT NULL
            COMMENT '账单分类 billing_category.id（新）' AFTER \`billingType\``,
      );
    }
    if (!(await this.hasIndex('billing', 'idx_billing_category_id'))) {
      await this.dataSource.query(
        `ALTER TABLE \`billing\` ADD KEY \`idx_billing_category_id\` (\`billing_category_id\`)`,
      );
    }
    if (!(await this.hasIndex('billing', 'idx_billing_user'))) {
      await this.dataSource.query(
        `ALTER TABLE \`billing\` ADD KEY \`idx_billing_user\` (\`user_id\`)`,
      );
    }
  }

  private async hasColumn(table: string, column: string): Promise<boolean> {
    const rows: Array<{ c: number | string }> = await this.dataSource.query(
      `SELECT COUNT(*) AS c FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
      [table, column],
    );
    return parseInt(String(rows[0]?.c ?? '0'), 10) > 0;
  }

  private async hasIndex(table: string, index: string): Promise<boolean> {
    const rows: Array<{ c: number | string }> = await this.dataSource.query(
      `SELECT COUNT(*) AS c FROM information_schema.statistics
       WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?`,
      [table, index],
    );
    return parseInt(String(rows[0]?.c ?? '0'), 10) > 0;
  }

  /** 按 ID + 归属用户查询未删除账单 */
  findById(id: string, userId: string): Promise<Billing | null> {
    return this.repo.findOneBy({ id, userId, enabled: 'Y' });
  }

  /** 构造未持久化的 Billing 实例 */
  create(entityLike: DeepPartial<Billing>): Billing {
    return this.repo.create(entityLike);
  }

  /** 保存账单 */
  save(billing: Billing): Promise<Billing> {
    return this.repo.save(billing);
  }

  /**
   * 分页查询（带 user 关联）。逻辑从 billing.service.findAll 下沉，返回原始行。
   *
   * `userIds` 是**家庭账本口径**（成员 > 1 人时的 IN 查询），由 service 从
   * familyId 校验后解析出来传入 —— 它不是 query 上的字段，客户端无法伪造。
   * 传了它就取代单人的 `query.userId` 条件。
   */
  async findList(
    query: QueryBillingDto,
    userIds?: string[],
  ): Promise<{ items: Billing[]; total: number }> {
    const {
      userId,
      startTime,
      endTime,
      platform,
      billingType,
      billingCategoryId,
      address,
      page = 1,
      pageSize = 10,
      type,
    } = query;

    const qb = this.repo
      .createQueryBuilder('billing')
      .where('billing.enabled = :enabled', { enabled: 'Y' });

    if (userIds) {
      /* fail-closed：解析出来是空集合就返回空结果。
         绝不能因为「没有条件」而落回下面的 else-if（那会变成查某个人的账），
         更不能让条件整个消失（那就是全站账单）。也不能生成 `IN ()`，那是非法 SQL。 */
      if (userIds.length === 0) {
        return { items: [], total: 0 };
      }
      qb.andWhere('billing.userId IN (:...userIds)', { userIds });
    } else if (userId) {
      qb.andWhere('billing.userId = :userId', { userId });
    }
    if (type) {
      qb.andWhere('billing.type = :type', { type });
    }
    if (startTime) {
      qb.andWhere('billing.billingTime >= :startTime', { startTime });
    }
    if (endTime) {
      qb.andWhere('billing.billingTime <= :endTime', { endTime });
    }
    if (platform?.length) {
      qb.andWhere('billing.platform IN (:...platform)', { platform });
    }
    // 旧分类过滤：与新的并列（不是 else if），过渡期内未更新的客户端继续可用
    if (billingType?.length) {
      qb.andWhere('billing.billingType IN (:...billingType)', { billingType });
    }
    if (billingCategoryId?.length) {
      qb.andWhere('billing.billingCategoryId IN (:...billingCategoryId)', {
        billingCategoryId,
      });
    }
    if (address) {
      qb.andWhere('billing.address LIKE :address', {
        address: `%${address}%`,
      });
    }

    const [items, total] = await qb
      .leftJoinAndSelect('billing.user', 'user')
      // 分类名一次 JOIN 出来，避免 N+1。注意这里故意不加 category.enabled='Y'：
      // 软删分类下的历史账单仍要能解析出名字，加了条件这些账单会渲染成 '-'
      .leftJoinAndSelect('billing.billingCategory', 'category')
      .select([
        'billing.id',
        'billing.value',
        'billing.platform',
        'billing.billingType',
        'billing.billingCategoryId',
        'billing.type',
        'billing.address',
        'billing.lng',
        'billing.lat',
        'billing.userId',
        'billing.billingTime',
        'billing.billingDesc',
        // 记账成员：必须显式列出，否则列表查不回来 —— 前端编辑时拿不到原值，
        // 保存会把 member 覆盖成默认值
        'billing.member',
        'billing.enabled',
        'billing.updateTime',
        'user.id',
        'user.userCode',
        'user.name',
        'user.nickname',
        'user.avatar',
        // 同理：这是显式投影，漏列就等于读回 null
        'category.id',
        'category.name',
      ])
      .orderBy('billing.billingTime', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return { items, total };
  }

  /**
   * 按平台/分类汇总支出金额。逻辑从 billing.service.getSummaryByPlatform 下沉。
   *
   * 分组表达式走 BILLING_SUMMARY_GROUPS 白名单，不再把请求参数拼进 SQL。
   * 别名统一为 `name`（前端只需读一个字段）。
   */
  async getSummaryByPlatform(
    query: BillingSummaryDto,
  ): Promise<Array<Record<string, string>>> {
    const { userId, startTime, endTime, type } = query;
    const inOutType = 'OUTPUT';
    const group =
      BILLING_SUMMARY_GROUPS[type] ?? BILLING_SUMMARY_GROUPS.platform;

    let qb = this.repo
      .createQueryBuilder('billing')
      .select(group.expr, 'name')
      .addSelect('SUM(billing.value)', 'totalValue')
      .where('billing.userId = :userId', { userId })
      .andWhere('billing.enabled = :enabled', { enabled: 'Y' })
      .andWhere('billing.type = :inOutType', { inOutType });

    if (group.needsJoin) {
      qb = qb.leftJoin('billing.billingCategory', 'category');
    }

    if (startTime) {
      qb = qb.andWhere('billing.billingTime >= :startTime', { startTime });
    }
    if (endTime) {
      qb = qb.andWhere('billing.billingTime <= :endTime', { endTime });
    }

    qb.groupBy(group.expr);

    return qb.getRawMany();
  }
}
