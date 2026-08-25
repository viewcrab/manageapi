// src/modules/user/qr-login.service.ts
import {
  Injectable,
  BadRequestException,
  Inject,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import Redis from 'ioredis';
import { UserService } from './user.service';
import { Cron } from '@nestjs/schedule';

// 扫码会话状态机：pending(待扫) -> scanned(已扫待确认) -> confirmed(已确认)
export type QrSessionStatus = 'pending' | 'scanned' | 'confirmed' | 'expired';

export interface QrSession {
  status: QrSessionStatus;
  userId?: string;
  userCode?: string;
  mobile?: string;
  nickName?: string;
  name?: string;
  avatar?: string;
  expiresAt: number; // 毫秒时间戳
}

// 为了便于存储，定义 Redis 存储格式（扁平化）
interface QrSessionRedis {
  status: QrSessionStatus;
  userId: string;
  userCode: string;
  mobile: string;
  nickName: string;
  name: string;
  avatar: string;
  expiresAt: number;
}

const QR_TTL_SECONDS = 5 * 60; // 5 分钟

@Injectable()
export class QrLoginService {
  private readonly logger = new Logger(QrLoginService.name);
  private readonly KEY_PREFIX = 'qr:session:';

  constructor(
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) {}

  // ============================================================
  //  生成一次性扫码会话
  // ============================================================
  async create(): Promise<{ ticket: string; expireIn: number }> {
    const ticket = randomUUID();
    const expiresAt = Date.now() + QR_TTL_SECONDS * 1000;

    const session: QrSessionRedis = {
      status: 'pending',
      userId: '',
      userCode: '',
      mobile: '',
      nickName: '',
      name: '',
      avatar: '',
      expiresAt,
    };

    const key = this.getKey(ticket);
    await this.redis.setex(key, QR_TTL_SECONDS, JSON.stringify(session));

    this.logger.debug(`[QR] 创建会话: ${ticket}`);

    return { ticket, expireIn: QR_TTL_SECONDS };
  }

  // ============================================================
  //  PC 端轮询：根据当前状态返回结果
  // ============================================================
  async getStatus(ticket: string): Promise<{
    status: QrSessionStatus;
    token?: string;
    userCode?: string;
    nickName?: string;
    name?: string;
    avatar?: string;
  }> {
    const session = await this.getSession(ticket);
    if (!session) {
      return { status: 'expired' };
    }

    // 检查是否过期（双重保险）
    if (session.expiresAt < Date.now()) {
      await this.deleteSession(ticket);
      return { status: 'expired' };
    }

    // ✅ scanned 状态：返回用户信息供 PC 显示「待确认」
    if (session.status === 'scanned') {
      return {
        status: 'scanned',
        userCode: session.userCode,
        nickName: session.nickName,
        name: session.name,
        avatar: session.avatar,
      };
    }

    // ✅ confirmed 状态：签发 PC token
    if (session.status === 'confirmed') {
      // 确保 mobile 存在（签发 token 需要）
      let mobile = session.mobile;
      if (!mobile && session.userId) {
        const user = await this.userService.findOne(session.userId);
        mobile = user?.mobile || '';
        // 更新 Redis 中的 mobile（延长有效期，便于后续复用）
        session.mobile = mobile;
        await this.saveSession(ticket, session);
      }

      const token = this.jwtService.sign(
        {
          id: session.userId,
          userCode: session.userCode,
          mobile: mobile,
          tokenType: 'temp',
        },
        {
          secret: process.env.JWT_SECRET,
          expiresIn: '12h',
        },
      );

      // ⚠️ 注意：确认后不删除 session，保留供 PC 重复获取 token
      // 但会在一段时间后自动过期（TTL 剩余时间）
      // 如需一次性使用，可在此 deleteSession(ticket)

      return {
        status: 'confirmed',
        token,
        userCode: session.userCode,
        nickName: session.nickName,
        name: session.name,
        avatar: session.avatar,
      };
    }

    return { status: session.status };
  }

  // ============================================================
  //  App 扫码后标记为已扫码
  // ============================================================
  async scan(
    ticket: string,
    userId: string,
  ): Promise<{ status: QrSessionStatus }> {
    const session = await this.getSession(ticket);

    if (!session) {
      throw new BadRequestException('二维码已失效，请刷新后重试');
    }

    if (session.status === 'expired' || session.expiresAt < Date.now()) {
      await this.deleteSession(ticket);
      throw new BadRequestException('二维码已过期，请刷新后重试');
    }

    if (session.status !== 'pending') {
      throw new BadRequestException(
        session.status === 'scanned'
          ? '该二维码已被扫码，请等待确认'
          : '该二维码已确认，请勿重复操作',
      );
    }

    const user = await this.userService.findOne(userId);
    if (!user) {
      throw new BadRequestException('用户不存在');
    }

    // 更新会话状态
    session.status = 'scanned';
    session.userId = userId;
    session.userCode = user.userCode;
    session.nickName = user.nickname || '';
    session.name = user.name || '';
    session.avatar = user.avatar || '';
    session.mobile = user.mobile || '';

    await this.saveSession(ticket, session);

    this.logger.log(`[QR] 用户 ${user.userCode} 扫码成功: ${ticket}`);

    return { status: 'scanned' };
  }

  // ============================================================
  //  App 确认登录
  // ============================================================
  async confirm(
    ticket: string,
    userId: string,
  ): Promise<{ status: QrSessionStatus }> {
    const session = await this.getSession(ticket);

    if (!session) {
      throw new BadRequestException('二维码已失效，请刷新后重试');
    }

    if (session.status === 'expired' || session.expiresAt < Date.now()) {
      await this.deleteSession(ticket);
      throw new BadRequestException('二维码已过期，请刷新后重试');
    }

    if (session.status !== 'scanned') {
      throw new BadRequestException(
        session.status === 'pending'
          ? '请先扫码再确认'
          : '该二维码已被确认，请勿重复操作',
      );
    }

    if (session.userId !== userId) {
      throw new BadRequestException('确认用户与扫码用户不一致');
    }

    session.status = 'confirmed';
    await this.saveSession(ticket, session);

    this.logger.log(`[QR] 用户 ${session.userCode} 确认登录: ${ticket}`);

    return { status: 'confirmed' };
  }

  // ============================================================
  //  取消扫码（PC 端取消/关闭页面时调用）
  // ============================================================
  async cancel(ticket: string): Promise<void> {
    await this.deleteSession(ticket);
    this.logger.debug(`[QR] 取消会话: ${ticket}`);
  }

  // ============================================================
  //  私有工具方法
  // ============================================================

  private getKey(ticket: string): string {
    return `${this.KEY_PREFIX}${ticket}`;
  }

  private async getSession(ticket: string): Promise<QrSession | null> {
    const key = this.getKey(ticket);
    const data = await this.redis.get(key);

    if (!data) {
      return null;
    }

    try {
      const parsed = JSON.parse(data) as QrSessionRedis;
      return {
        status: parsed.status,
        userId: parsed.userId || undefined,
        userCode: parsed.userCode || undefined,
        mobile: parsed.mobile || undefined,
        nickName: parsed.nickName || undefined,
        name: parsed.name || undefined,
        avatar: parsed.avatar || undefined,
        expiresAt: parsed.expiresAt,
      };
    } catch {
      return null;
    }
  }

  private async saveSession(ticket: string, session: QrSession): Promise<void> {
    const key = this.getKey(ticket);

    // 计算剩余 TTL
    const ttl = Math.max(1, Math.ceil((session.expiresAt - Date.now()) / 1000));

    const data: QrSessionRedis = {
      status: session.status,
      userId: session.userId || '',
      userCode: session.userCode || '',
      mobile: session.mobile || '',
      nickName: session.nickName || '',
      name: session.name || '',
      avatar: session.avatar || '',
      expiresAt: session.expiresAt,
    };

    await this.redis.setex(key, ttl, JSON.stringify(data));
  }

  private async deleteSession(ticket: string): Promise<void> {
    const key = this.getKey(ticket);
    await this.redis.del(key);
  }

  // ============================================================
  //  清理所有过期会话（可由定时任务调用）
  // ============================================================
  async cleanupExpired(): Promise<number> {
    const pattern = `${this.KEY_PREFIX}*`;
    const keys = await this.redis.keys(pattern);

    if (keys.length === 0) return 0;

    let cleaned = 0;
    for (const key of keys) {
      const data = await this.redis.get(key);
      if (data) {
        try {
          const parsed = JSON.parse(data) as QrSessionRedis;
          if (parsed.expiresAt < Date.now()) {
            await this.redis.del(key);
            cleaned++;
          }
        } catch {
          // 无效数据直接删除
          await this.redis.del(key);
          cleaned++;
        }
      }
    }

    this.logger.debug(`[QR] 清理过期会话: ${cleaned} 个`);
    return cleaned;
  }

  /**
   * 每小时清理一次过期会话（兜底）
   */
  @Cron('0 * * * *')
  async handleCronCleanup() {
    const cleaned = await this.cleanupExpired();
    if (cleaned > 0) {
      this.logger.log(`[QR-Cron] 清理过期会话: ${cleaned} 个`);
    }
  }
}
