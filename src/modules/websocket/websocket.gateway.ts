import {
  WebSocketGateway,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MessageService } from './services/message.service';
import { GroupChatService } from './services/group.service';

// 定义 WebRTC 信令消息类型
interface WebRTCMessage {
  type: string;
  from: string;
  to: string;
  signal: any;
  [key: string]: any;
}

// 定义TokenData类型
interface TokenData {
  userCode: string;
  userId: string;
  mobile: string;
  tokenType: string;
  [key: string]: any;
}

// 定义消息类型
interface MessageData {
  message: string;
  [key: string]: any;
}

// 定义连接成功消息类型
interface ConnectedData {
  message: string;
  clientId: string;
}

// 定义回复消息类型
interface ReplyMessageData {
  from: string;
  message: string;
  timestamp: string;
  [key: string]: any;
}

// 定义聊天消息类型
interface ChatMessageData {
  type: string;
  content: string;
  receiver: string;
  receiverName: string;
  chatType?: string; // 'single' | 'group'
  groupId?: string;
  [key: string]: any;
}

// 定义用户信息类型
interface UserSetItem {
  userCode: string;
  token: string;
  type: string;
}

export interface UserInfo {
  userCode: string;
  userId: string;
  mobile: string;
  tokenType: string;
  token: string;
  [key: string]: any;
}

@WebSocketGateway({
  // 明确指定路径和端口
  path: '/socket.io', // 默认路径
  cors: {
    origin: '*', // 允许所有来源
    credentials: true,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  },
  // 心跳配置：客户端被杀（SIGKILL）时 Dart 代码来不及发离线通知，
  // 只能靠服务端心跳超时检测。默认 25s+20s=45s 太久，缩短到 5s+3s=8s。
  // pingInterval: 每 5 秒服务端发一次 ping
  // pingTimeout:  3 秒没收到 pong 就认为连接断开 → 触发 disconnect → 移除在线状态并广播
  pingInterval: 5000,
  pingTimeout: 3000,
  // 如果使用独立的 WebSocket 端口，取消注释
  // port: 3001, // WebSocket 独立端口
})
export class WebSocketGatewayService
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private logger = new Logger('WebSocketGateway');
  private connectedClients: Map<string, Socket> = new Map();
  private clientUsers: Map<string, UserInfo> = new Map();
  // 多端登录：一个用户 id → 多个客户端 socket id（PC / Flutter 同时在线）
  private userClients: Map<string, Set<string>> = new Map();
  private onlineUsers: Set<UserInfo> = new Set();

  constructor(
    @Inject(MessageService)
    private messageService: MessageService,
    @Inject(GroupChatService)
    private groupChatService: GroupChatService,
    @Inject(JwtService)
    private jwtService: JwtService,
  ) {}

  handleConnection(client: Socket) {
    this.connectedClients.set(client.id, client);
    this.logger.log(`Client connected: ${client.id}`);
    this.logger.log(`Total connected clients: ${this.connectedClients.size}`);

    // 向客户端发送连接成功消息
    const connectedData: ConnectedData = {
      message: 'Connected to WebSocket server',
      clientId: client.id,
    };
    client.emit('connected', connectedData);
  }

  handleDisconnect(client: Socket) {
    const userInfo = this.clientUsers.get(client.id);
    if (userInfo) {
      // 多端登录：仅当该用户最后一个客户端断开时才移除在线状态
      const isLast = this.removeUserClient(userInfo.id, client.id);
      if (isLast) {
        // 从 onlineUsers 中删除用户信息
        this.onlineUsers.forEach((user) => {
          if (user.id === userInfo.id) {
            this.onlineUsers.delete(user);
          }
        });
        // 广播在线用户列表更新
        this.broadcastOnlineUsers();
      }
      this.logger.log(
        `User ${userInfo.userCode}(id=${userInfo.id}) client ${client.id} disconnected${isLast ? ' (last)' : ''}`,
      );
    }
    this.clientUsers.delete(client.id);
    this.connectedClients.delete(client.id);
    this.logger.log(`Client disconnected: ${client.id}`);
    this.logger.log(`Total connected clients: ${this.connectedClients.size}`);
  }

  @SubscribeMessage('ping')
  handlePing(client: Socket, data: Record<string, any>) {
    this.logger.log(`Ping received from ${client.id}: ${JSON.stringify(data)}`);
    return {
      event: 'pong',
      data: {
        message: 'Pong response',
        timestamp: new Date().toISOString(),
        ...data,
      },
    };
  }

  @SubscribeMessage('message')
  handleMessage(client: Socket, data: MessageData) {
    this.logger.log(
      `Message received from ${client.id}: ${JSON.stringify(data)}`,
    );

    // 处理不同类型的消息
    if (data.type === 'USER_INFO') {
      console.log('USER_INFO:', data.data);
      this.handleUserInfo(client, data.data, data.token);
    } else if (data.type === 'CHAT_MESSAGE') {
      this.handleChatMessage(client, data as any);
      return;
    } else if (data.type === 'CLEAR_USER_INFO') {
      this.handleClearUserInfo(client);
    } else {
      // 广播消息给所有客户端（除了聊天消息）
      const broadcastMessage: ReplyMessageData = {
        from: client.id,
        timestamp: new Date().toISOString(),
        ...data,
      };
      this.server.emit('message', broadcastMessage);
    }

    // 也可以只回复发送者
    const replyMessage: ReplyMessageData = {
      from: 'server',
      timestamp: new Date().toISOString(),
      ...data,
    };
    client.emit('message', replyMessage);
  }

  // 处理用户信息
  private async handleUserInfo(
    client: Socket,
    userInfo: UserInfo,
    token: string,
  ) {
    try {
      // 解析token
      if (!token) {
        this.logger.warn('User info without token');
        this.sendToClient(client.id, 'message', {
          type: 'ERROR',
          message: 'Token is required',
        });
        return;
      }

      // 验证token
      const decoded = this.jwtService.verify<TokenData>(token, {
        secret: process.env.JWT_SECRET as string,
      });

      // 验证token类型
      if (!decoded.tokenType) {
        this.logger.warn('Invalid token type');
        this.sendToClient(client.id, 'message', {
          type: 'ERROR',
          message: 'Invalid token type',
        });
        return;
      }

      // 合并 token 中的用户身份信息（id / userCode），解决 USER_INFO 可能为空字段导致 userCode/Id 丢失的问题
      // 关键：id 统一转成 string，避免 JWT decoded.id 为 number 而 Map key 类型不一致
      // （Map 严格区分 number 与 string key，会导致 userClients.get('123') 查不到 set(123) 的映射）
      const updatedUserInfo: UserInfo = {
        ...userInfo,
        id: String(userInfo?.id || decoded.id || ''),
        userId: String((userInfo as any)?.userId || decoded.id || ''),
        userCode: userInfo?.userCode || decoded.userCode,
        mobile: userInfo?.mobile || decoded.mobile,
        name: userInfo?.name || (userInfo as any)?.nickName || decoded.userCode,
        nickName: (userInfo as any)?.nickName || userInfo?.name || decoded.userCode,
      };

      // 必须保证 id 非空，否则后续分表存储、消息转发都会失败
      if (!updatedUserInfo.id) {
        this.logger.warn(
          `USER_INFO 缺少 id，token decoded=${JSON.stringify(
            decoded,
          )}，userInfo=${JSON.stringify(userInfo)}`,
        );
        this.sendToClient(client.id, 'message', {
          type: 'ERROR',
          message: 'User info invalid (missing id)',
        });
        return;
      }

      // 存储用户信息（统一用 id 作为 userClients 的键，多端登录允许多个 client 同时在线）
      this.clientUsers.set(client.id, updatedUserInfo);
      this.addUserClient(updatedUserInfo.id, client.id);
      // 先删除可能存在的旧用户信息
      this.onlineUsers.forEach((user) => {
        if (user.id === updatedUserInfo.id) {
          this.onlineUsers.delete(user);
        }
      });
      // 添加新的用户信息
      this.onlineUsers.add(updatedUserInfo);
      this.logger.log(
        `User ${updatedUserInfo.userCode}(id=${updatedUserInfo.id}) connected with client ${client.id}`,
      );

      // 广播在线用户列表
      this.broadcastOnlineUsers();

      // 获取用户的未读消息（统一用 id 查询）
      const unreadMessages = await this.messageService.getUnreadMessages(
        updatedUserInfo.id,
      );
      if (unreadMessages.length > 0) {
        this.sendToClient(client.id, 'message', {
          type: 'UNREAD_MESSAGES',
          data: unreadMessages,
        });
      }
    } catch (error) {
      this.logger.error('Token verification failed:', error);
      this.sendToClient(client.id, 'message', {
        type: 'ERROR',
        message: 'Invalid token',
      });
    }
  }

  // 处理聊天消息
  // sender / receiver 统一使用用户 id（不再用 userCode）
  private async handleChatMessage(client: Socket, data: ChatMessageData) {
    // 群聊消息：chatType='group' 或带 groupId
    if (data.chatType === 'group' || data.groupId) {
      await this.handleGroupChatMessage(client, data as any);
      return;
    }

    const userInfo = this.clientUsers.get(client.id);

    // 最终发送者身份：优先 socket 绑定的 userInfo.id，若缺失则回退到客户端直接带过来的 sender（兜底）
    // 统一 String() 转换，保证与 userClients Map 的 key 类型一致
    const senderId: string = String(userInfo?.id || (data as any).sender || '');
    const senderName: string =
      String(
        userInfo?.name || userInfo?.nickName || userInfo?.userCode || '',
      ) || String((data as any).senderName || '') || senderId;
    const receiverId: string = String(data.receiver || '');

    if (!senderId) {
      this.logger.warn(
        `Chat message missing sender. clientId=${client.id}, userInfo=${JSON.stringify(
          userInfo,
        )}, data=${JSON.stringify(data)}`,
      );
      return;
    }
    if (!receiverId) {
      this.logger.warn(
        `Chat message missing receiver. sender=${senderId}, data=${JSON.stringify(
          data,
        )}`,
      );
      return;
    }

    this.logger.log(
      `Chat message from ${senderId} to ${receiverId}: ${data.content}`,
    );

    // 构建聊天消息（sender/receiver 均为用户 id）
    const chatMessageData = {
      id: '',
      sender: senderId,
      senderName,
      receiver: receiverId,
      receiverName: data.receiverName,
      content: data.content,
      isRead: false,
      messageType: (data as any).messageType || 'text',
      createTime: Math.floor(Date.now() / 1000),
      updateTime: Math.floor(Date.now() / 1000),
      duration: (data as any).duration,
      audioUrl: (data as any).audioUrl,
    };

    // 保存消息到数据库
    const savedMessage = await this.messageService.saveMessage(chatMessageData);

    // 构建发送给客户端的消息（sender/receiver 用 id）
    const chatMessage = {
      type: 'CHAT_MESSAGE',
      id: savedMessage.id,
      content: data.content,
      sender: senderId,
      senderName,
      receiver: receiverId,
      receiverName: data.receiverName,
      createTime: savedMessage.createTime,
      timestamp: new Date(savedMessage.createTime * 1000).toISOString(),
      isRead: savedMessage.isRead,
      messageType: chatMessageData.messageType,
      duration: chatMessageData.duration,
      audioUrl: chatMessageData.audioUrl,
    };

    // 发送给接收者的所有在线客户端（多端同时接收）
    const receiverSent = this.sendToUser(receiverId, 'message', chatMessage);
    if (receiverSent > 0) {
      this.logger.log(
        `Message sent to receiver ${receiverId} (${receiverSent} clients)`,
      );
    } else {
      this.logger.warn(`Receiver ${receiverId} not found`);
    }

    // 同步给发送者的其他设备（多端登录：PC 发消息，Flutter 也能看到这条已发送消息）
    for (const cid of this.getUserClientIds(senderId)) {
      if (cid === client.id) continue;
      this.sendToClient(cid, 'message', chatMessage);
    }

    // 回复发送者本设备（含入库生成的 id + createTime）
    this.sendToClient(client.id, 'message', {
      ...chatMessage,
      type: 'CHAT_MESSAGE_SUCCESS',
    });
  }

  // 处理群聊消息：校验成员 → 落库 → 广播给所有在线成员（除发送者）
  private async handleGroupChatMessage(client: Socket, data: any) {
    const userInfo = this.clientUsers.get(client.id);
    const senderId: string = String(userInfo?.id || data.sender || '');
    const groupId: string = String(data.groupId || data.receiver || '');

    if (!senderId) {
      this.logger.warn(`Group message missing sender. clientId=${client.id}`);
      return;
    }
    if (!groupId) {
      this.logger.warn(`Group message missing groupId. sender=${senderId}`);
      return;
    }

    // 校验发送者是群成员
    const isMember = await this.groupChatService.isMember(groupId, senderId);
    if (!isMember) {
      this.logger.warn(`Group message sender not member: sender=${senderId} group=${groupId}`);
      return;
    }

    // 群内显示名：成员昵称优先，回退 user 表 name/nickname
    const senderName =
      (await this.groupChatService.getMemberDisplayName(groupId, senderId)) ||
      String(userInfo?.name || userInfo?.nickName || data.senderName || '') ||
      senderId;

    const saved = await this.groupChatService.saveGroupMessage({
      groupId,
      sender: senderId,
      senderName,
      content: data.content,
      messageType: (data as any).messageType || 'text',
      audioUrl: (data as any).audioUrl,
      duration: (data as any).duration,
    });

    const chatMessage = {
      type: 'CHAT_MESSAGE',
      chatType: 'group',
      groupId,
      id: saved.id,
      content: data.content,
      sender: senderId,
      senderName,
      receiver: groupId,
      createTime: saved.createTime,
      timestamp: new Date(saved.createTime * 1000).toISOString(),
      messageType: (data as any).messageType || 'text',
      duration: (data as any).duration,
      audioUrl: (data as any).audioUrl,
    };

    // 广播给所有在线成员的所有设备（含发送者的其他设备，多端同步）
    const memberIds = await this.groupChatService.getMemberIds(groupId);
    for (const memberId of memberIds) {
      for (const cid of this.getUserClientIds(memberId)) {
        // 发送者本设备稍后用 CHAT_MESSAGE_SUCCESS 回发，这里跳过
        if (memberId === senderId && cid === client.id) continue;
        this.sendToClient(cid, 'message', chatMessage);
      }
    }

    // 回发发送者本设备（含入库生成的 id + createTime）
    this.sendToClient(client.id, 'message', {
      ...chatMessage,
      type: 'CHAT_MESSAGE_SUCCESS',
    });
  }

  // 处理清除用户信息
  private handleClearUserInfo(client: Socket) {
    const userInfo = this.clientUsers.get(client.id);
    if (userInfo) {
      // 多端登录：仅当最后一个客户端被清除时才移除在线状态
      const isLast = this.removeUserClient(userInfo.id, client.id);
      this.clientUsers.delete(client.id);
      if (isLast) {
        // 从 onlineUsers 中删除用户信息
        this.onlineUsers.forEach((user) => {
          if (user.id === userInfo.id) {
            this.onlineUsers.delete(user);
          }
        });
        // 广播在线用户列表更新
        this.broadcastOnlineUsers();
      }
      this.logger.log(
        `User ${userInfo.userCode}(id=${userInfo.id}) cleared from client ${client.id}${isLast ? ' (last)' : ''}`,
      );
    }
  }

  // 广播在线用户列表
  private broadcastOnlineUsers() {
    const onlineUserList = Array.from(this.onlineUsers).map(user => ({
      ...user
    }));
    this.broadcast('onlineUsers', {
      type: 'ONLINE_USERS',
      users: onlineUserList,
      timestamp: new Date().toISOString(),
    });
  }

  // 获取在线用户列表（公共方法，供其他模块调用）
  getOnlineUsers(): UserInfo[] {
    return Array.from(this.onlineUsers);
  }

  // 发送消息给指定客户端
  sendToClient(clientId: string, event: string, data: Record<string, any>) {
    const client = this.connectedClients.get(clientId);
    if (client) {
      client.emit(event, data);
      return true;
    }
    return false;
  }

  // ==================== 多端登录辅助方法 ====================

  /** 用户新增一个在线客户端 */
  private addUserClient(userId: string, clientId: string) {
    let set = this.userClients.get(userId);
    if (!set) {
      set = new Set();
      this.userClients.set(userId, set);
    }
    set.add(clientId);
  }

  /** 移除用户的某个客户端，返回是否为其最后一个客户端 */
  private removeUserClient(userId: string, clientId: string): boolean {
    const set = this.userClients.get(userId);
    if (!set) return true;
    set.delete(clientId);
    if (set.size === 0) {
      this.userClients.delete(userId);
      return true;
    }
    return false;
  }

  /** 获取某用户的所有在线客户端 id */
  private getUserClientIds(userId: string): string[] {
    const set = this.userClients.get(userId);
    return set ? Array.from(set) : [];
  }

  /** 发送给某用户的所有在线客户端（多端同时接收），返回成功发送数量 */
  private sendToUser(
    userId: string,
    event: string,
    data: Record<string, any>,
  ): number {
    const ids = this.getUserClientIds(userId);
    let sent = 0;
    for (const cid of ids) {
      if (this.sendToClient(cid, event, data)) sent++;
    }
    return sent;
  }

  // 广播消息给所有客户端
  broadcast(event: string, data: Record<string, any>) {
    this.server.emit(event, data);
  }

  // 广播消息给除了指定客户端外的所有客户端
  broadcastExcept(clientId: string, event: string, data: Record<string, any>) {
    this.server.emit(event, data);
  }

  // 获取聊天历史记录
  @SubscribeMessage('getChatHistory')
  async handleGetChatHistory(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: { user1: string; user2: string; limit?: number; beforeTime?: number, page?: number },
  ) {
    const userInfo = this.clientUsers.get(client.id);
    if (!userInfo) {
      this.logger.warn(
        'Get chat history request from client without user info',
      );
      client.emit('getChatHistory-response', {
        type: 'ERROR',
        message: 'User not authenticated',
      });
      return;
    }

    const { user1, user2, limit = 30, beforeTime, page = 1 } = data;
    console.log('getChatHistory request:', data);
    const chatHistory = await this.messageService.getChatHistory(
      user1,
      user2,
      limit,
      page,
      beforeTime,
    );
    client.emit('getChatHistory-response', chatHistory);
  }

  // 标记消息为已读
  @SubscribeMessage('markAsRead')
  async handleMarkAsRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string },
  ) {
    const userInfo = this.clientUsers.get(client.id);
    if (!userInfo) {
      this.logger.warn('Mark as read request from client without user info');
      client.emit('markAsRead-response', {
        type: 'ERROR',
        message: 'User not authenticated',
      });
      return;
    }

    const { messageId } = data;
    await this.messageService.markAsRead(messageId);

    client.emit('markAsRead-response', {
      type: 'MARKED_AS_READ',
      messageId,
    });
  }

  // 获取未读消息数量
  @SubscribeMessage('getUnreadCount')
  async handleGetUnreadCount(@ConnectedSocket() client: Socket) {
    const userInfo = this.clientUsers.get(client.id);
    if (!userInfo) {
      this.logger.warn(
        'Get unread count request from client without user info',
      );
      return {
        type: 'ERROR',
        message: 'User not authenticated',
      };
    }

    const unreadCount = await this.messageService.getUnreadCount(
      userInfo.id,
    );
    return {
      type: 'UNREAD_COUNT',
      count: unreadCount,
    };
  }

  // 处理 WebRTC 信令消息
  @SubscribeMessage('webrtc')
  handleWebRTCMessage(client: Socket, data: WebRTCMessage) {
    this.logger.log(
      `WebRTC signal received from ${client.id}: ${JSON.stringify(data)}`,
    );

    const userInfo = this.clientUsers.get(client.id);
    if (!userInfo) {
      this.logger.warn('WebRTC signal received from client without user info');
      this.sendToClient(client.id, 'webrtc', {
        type: 'ERROR',
        message: 'User not authenticated',
      });
      return;
    }

    // 确保消息包含发送者信息（from 用 id）
    const webrtcMessage: WebRTCMessage = {
      ...data,
      from: userInfo.id,
    };

    // 查找接收者的所有在线客户端（多端同时接收信令）
    const receiverClientIds = this.getUserClientIds(data.to);
    if (receiverClientIds.length > 0) {
      for (const cid of receiverClientIds) {
        this.sendToClient(cid, 'webrtc', webrtcMessage);
      }
      this.logger.log(
        `WebRTC signal forwarded from ${userInfo.id} to ${data.to} (${receiverClientIds.length} clients)`,
      );
    } else {
      // 接收者不在线
      this.logger.warn(`WebRTC signal receiver ${data.to} not online`);
      this.sendToClient(client.id, 'webrtc', {
        type: 'ERROR',
        message: 'Receiver not online',
        to: data.to,
      });
    }
  }

  // 处理 WebRTC 连接请求
  @SubscribeMessage('webrtc:connect')
  handleWebRTCConnect(
    client: Socket,
    data: { to: string; callType?: 'video' | 'audio' },
  ) {
    const userInfo = this.clientUsers.get(client.id);
    if (!userInfo) {
      this.logger.warn('WebRTC connect request from client without user info');
      const noAuth = {
        type: 'ERROR',
        message: 'User not authenticated',
      };
      this.sendToClient(client.id, 'webrtc:connect', noAuth);
      // 同时走 response，立即失败不挂超时
      this.sendToClient(client.id, 'webrtc:response', {
        type: 'RESPONSE',
        accepted: false,
        reason: 'User not authenticated',
      });
      return;
    }

    const receiverClientIds = this.getUserClientIds(data.to);
    if (receiverClientIds.length > 0) {
      // 转发连接请求给接收者的所有设备（from 用 id，带 callType 区分视频/语音）
      for (const cid of receiverClientIds) {
        this.sendToClient(cid, 'webrtc:connect', {
          type: 'REQUEST',
          from: userInfo.id,
          to: data.to,
          callType: data.callType || 'video',
        });
      }
      this.logger.log(
        `WebRTC connect request from ${userInfo.id} to ${data.to} (${data.callType || 'video'}, ${receiverClientIds.length} clients)`,
      );
    } else {
      // 对方不在线：同时发到 webrtc:connect（保持向后兼容）和 webrtc:response
      // （让发起方的 completer 立即失败，而不是挂 45 秒超时）
      this.sendToClient(client.id, 'webrtc:connect', {
        type: 'ERROR',
        message: 'Receiver not online',
        to: data.to,
      });
      this.sendToClient(client.id, 'webrtc:response', {
        type: 'RESPONSE',
        from: data.to,
        to: userInfo.id,
        accepted: false,
        reason: 'Receiver not online',
      });
    }
  }

  // 处理 WebRTC 连接响应
  @SubscribeMessage('webrtc:response')
  handleWebRTCResponse(
    client: Socket,
    data: { to: string; accepted: boolean; reason?: string },
  ) {
    const userInfo = this.clientUsers.get(client.id);
    if (!userInfo) {
      this.logger.warn('WebRTC response from client without user info');
      this.sendToClient(client.id, 'webrtc:response', {
        type: 'ERROR',
        message: 'User not authenticated',
      });
      return;
    }

    const receiverClientIds = this.getUserClientIds(data.to);
    if (receiverClientIds.length > 0) {
      // 转发连接响应给请求者的所有设备（from 用 id，带 reason 拒绝原因）
      for (const cid of receiverClientIds) {
        this.sendToClient(cid, 'webrtc:response', {
          type: 'RESPONSE',
          from: userInfo.id,
          to: data.to,
          accepted: data.accepted,
          reason: data.reason,
        });
      }
      this.logger.log(
        `WebRTC connect response from ${userInfo.id} to ${data.to}: ${data.accepted}`,
      );
    } else {
      this.sendToClient(client.id, 'webrtc:response', {
        type: 'ERROR',
        message: 'Receiver not online',
        to: data.to,
      });
    }
  }

  // 处理 WebRTC 挂断通知（任一方挂断时通知对方清理资源）
  @SubscribeMessage('webrtc:end')
  handleWebRTCEnd(
    client: Socket,
    data: { to: string; duration?: number },
  ) {
    const userInfo = this.clientUsers.get(client.id);
    if (!userInfo) {
      this.logger.warn('WebRTC end from client without user info');
      return;
    }

    const receiverClientIds = this.getUserClientIds(data.to);
    if (receiverClientIds.length > 0) {
      // 转发挂断通知给对方的所有设备（from 用 id，带通话时长用于聊天记录）
      for (const cid of receiverClientIds) {
        this.sendToClient(cid, 'webrtc:end', {
          type: 'END',
          from: userInfo.id,
          to: data.to,
          duration: data.duration || 0,
        });
      }
      this.logger.log(
        `WebRTC end from ${userInfo.id} to ${data.to} (duration=${data.duration || 0}s)`,
      );
    }
  }
}
