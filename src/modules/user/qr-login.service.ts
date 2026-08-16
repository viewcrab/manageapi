import { Injectable, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { UserService } from './user.service';

// 扫码会话状态机：pending(待扫) -> scanned(已扫待确认) -> confirmed(已确认)
export type QrSessionStatus = 'pending' | 'scanned' | 'confirmed';

interface QrSession {
  status: QrSessionStatus;
  userId?: string;
  userCode?: string;
  mobile?: string;
  nickName?: string;
  name?: string;
  avatar?: string;
  expiresAt: number;
}

const QR_TTL_MS = 5 * 60 * 1000; // 5 分钟有效期

@Injectable()
export class QrLoginService {
  private sessions = new Map<string, QrSession>();

  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) {}

  // 生成一次性扫码会话
  create() {
    this.pruneExpired();
    const ticket = randomUUID();
    this.sessions.set(ticket, {
      status: 'pending',
      expiresAt: Date.now() + QR_TTL_MS,
    });
    return { ticket, expireIn: Math.floor(QR_TTL_MS / 1000) };
  }

  // PC 端轮询：根据当前状态返回结果；confirmed 时下发 PC token
  async getStatus(ticket: string) {
    this.pruneExpired();
    const session = this.sessions.get(ticket);
    if (!session) {
      return { status: 'expired' as QrSessionStatus };
    }

    if (session.status === 'scanned') {
      return {
        status: session.status,
        userCode: session.userCode,
        nickName: session.nickName,
        name: session.name,
        avatar: session.avatar,
      };
    }

    if (session.status === 'confirmed') {
      // 确认后补取 mobile 用于签发 PC token（与 loginPC 一致）
      if (!session.mobile && session.userId) {
        const user = await this.userService.findOne(session.userId);
        session.mobile = user?.mobile;
      }
      const token = this.jwtService.sign(
        {
          id: session.userId,
          userCode: session.userCode,
          mobile: session.mobile,
          tokenType: 'temp',
        },
        {
          secret: process.env.JWT_SECRET,
          expiresIn: '12h',
        },
      );
      return {
        status: session.status,
        token,
        userCode: session.userCode,
        nickName: session.nickName,
        name: session.name,
        avatar: session.avatar,
      };
    }

    return { status: session.status };
  }

  // App 扫码后标记为已扫码，供 PC 显示「已扫码，请在手机上确认」
  async scan(ticket: string, userId: string) {
    this.pruneExpired();
    const session = this.sessions.get(ticket);
    if (!session || session.status !== 'pending') {
      throw new BadRequestException('二维码已失效，请刷新后重试');
    }
    const user = await this.userService.findOne(userId);
    session.status = 'scanned';
    session.userId = userId;
    session.userCode = user?.userCode;
    session.nickName = user?.nickname;
    session.name = user?.name;
    session.avatar = user?.avatar;
    session.mobile = user?.mobile;
    return { status: session.status };
  }

  // App 确认登录，PC 端随后轮询拿到 token
  async confirm(ticket: string, userId: string) {
    this.pruneExpired();
    const session = this.sessions.get(ticket);
    if (!session || session.status !== 'scanned') {
      throw new BadRequestException('二维码已失效，请刷新后重试');
    }
    if (session.userId !== userId) {
      throw new BadRequestException('确认用户与扫码用户不一致');
    }
    session.status = 'confirmed';
    return { status: session.status };
  }

  private pruneExpired() {
    const now = Date.now();
    for (const [ticket, session] of this.sessions) {
      if (session.expiresAt < now) {
        this.sessions.delete(ticket);
      }
    }
  }
}
