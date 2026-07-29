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
  private userClients: Map<string, string> = new Map();
  private onlineUsers: Set<UserInfo> = new Set();

  constructor(
    @Inject(MessageService)
    private messageService: MessageService,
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
      this.userClients.delete(userInfo.userCode);
      // 从 onlineUsers 中删除用户信息
      this.onlineUsers.forEach((user) => {
        if (user.userCode === userInfo.userCode) {
          this.onlineUsers.delete(user);
        }
      });
      // 广播在线用户列表更新
      this.broadcastOnlineUsers();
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

      // 更新userInfo对象，添加从token中获取的信息
      const updatedUserInfo = {
        ...userInfo
      };

      // 存储用户信息（统一用 userCode 作为 userClients 的键）
      this.clientUsers.set(client.id, updatedUserInfo);
      this.userClients.set(updatedUserInfo.userCode, client.id);
      // 先删除可能存在的旧用户信息
      this.onlineUsers.forEach((user) => {
        if (user.userCode === updatedUserInfo.userCode) {
          this.onlineUsers.delete(user);
        }
      });
      // 添加新的用户信息
      this.onlineUsers.add(updatedUserInfo);
      this.logger.log(
        `User ${updatedUserInfo.userCode} connected with client ${client.id}`,
      );

      // 广播在线用户列表
      this.broadcastOnlineUsers();

      // 获取用户的未读消息
      const unreadMessages = await this.messageService.getUnreadMessages(
        updatedUserInfo.userCode,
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
  private async handleChatMessage(client: Socket, data: ChatMessageData) {
    const userInfo = this.clientUsers.get(client.id);
    if (!userInfo) {
      this.logger.warn('Chat message received from client without user info');
      return;
    }

    this.logger.log(
      `Chat message from ${userInfo.userCode} to ${data.receiver}: ${data.content}`,
    );

    // 构建聊天消息
    const chatMessageData = {
      id: '',
      sender: userInfo.userCode,
      senderName: userInfo.name || userInfo.nickName,
      receiver: data.receiver,
      receiverName: data.receiverName,
      content: data.content,
      isRead: false,
      messageType: 'text',
      createTime: Math.floor(Date.now() / 1000),
      updateTime: Math.floor(Date.now() / 1000),
    };

    // 保存消息到数据库
    const savedMessage = await this.messageService.saveMessage(chatMessageData);

    // 构建发送给客户端的消息
    const chatMessage = {
      type: 'CHAT_MESSAGE',
      id: savedMessage.id,
      content: data.content,
      sender: userInfo.userCode,
      senderName: userInfo.name || userInfo.nickName || userInfo.userCode,
      receiver: data.receiver,
      receiverName: data.receiverName,
      timestamp: new Date(savedMessage.createTime * 1000).toISOString(),
      isRead: savedMessage.isRead,
    };

    // 发送消息给接收者
    let receiverClientId = this.userClients.get(data.receiver);
    // 如果找不到接收者，尝试通过 userCode 查找
    if (!receiverClientId) {
      // 遍历 onlineUsers 查找匹配的用户
      for (const user of this.onlineUsers) {
        if (user.userCode === data.receiver || user.userId === data.receiver) {
          receiverClientId = this.userClients.get(user.userCode);
          break;
        }
      }
    }
    if (receiverClientId) {
      this.sendToClient(receiverClientId, 'message', chatMessage);
      this.logger.log(`Message sent to receiver ${data.receiver} (client: ${receiverClientId})`);
    } else {
      this.logger.warn(`Receiver ${data.receiver} not found`);
    }

    chatMessage.type = 'CHAT_MESSAGE_SUCCESS';
    // 回复发送者
    this.sendToClient(client.id, 'message', chatMessage);
  }

  // 处理清除用户信息
  private handleClearUserInfo(client: Socket) {
    const userInfo = this.clientUsers.get(client.id);
    if (userInfo) {
      this.userClients.delete(userInfo.userCode);
      this.clientUsers.delete(client.id);
      // 从 onlineUsers 中删除用户信息
      this.onlineUsers.forEach((user) => {
        if (user.userCode === userInfo.userCode) {
          this.onlineUsers.delete(user);
        }
      });
      this.logger.log(
        `User ${userInfo.userCode} cleared from client ${client.id}`,
      );
      // 广播在线用户列表更新
      this.broadcastOnlineUsers();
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
      userInfo.userCode,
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

    // 确保消息包含发送者信息
    const webrtcMessage: WebRTCMessage = {
      ...data,
      from: userInfo.userCode,
    };

    // 查找接收者的客户端
    const receiverClientId = this.userClients.get(data.to);
    if (receiverClientId) {
      // 转发信令消息给接收者
      this.sendToClient(receiverClientId, 'webrtc', webrtcMessage);
      this.logger.log(
        `WebRTC signal forwarded from ${userInfo.userCode} to ${data.to}`,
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
  handleWebRTCConnect(client: Socket, data: { to: string }) {
    const userInfo = this.clientUsers.get(client.id);
    if (!userInfo) {
      this.logger.warn('WebRTC connect request from client without user info');
      this.sendToClient(client.id, 'webrtc:connect', {
        type: 'ERROR',
        message: 'User not authenticated',
      });
      return;
    }

    const receiverClientId = this.userClients.get(data.to);
    if (receiverClientId) {
      // 转发连接请求给接收者
      this.sendToClient(receiverClientId, 'webrtc:connect', {
        type: 'REQUEST',
        from: userInfo.userCode,
        to: data.to,
      });
      this.logger.log(
        `WebRTC connect request from ${userInfo.userCode} to ${data.to}`,
      );
    } else {
      this.sendToClient(client.id, 'webrtc:connect', {
        type: 'ERROR',
        message: 'Receiver not online',
        to: data.to,
      });
    }
  }

  // 处理 WebRTC 连接响应
  @SubscribeMessage('webrtc:response')
  handleWebRTCResponse(
    client: Socket,
    data: { to: string; accepted: boolean },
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

    const receiverClientId = this.userClients.get(data.to);
    if (receiverClientId) {
      // 转发连接响应给请求者
      this.sendToClient(receiverClientId, 'webrtc:response', {
        type: 'RESPONSE',
        from: userInfo.userCode,
        to: data.to,
        accepted: data.accepted,
      });
      this.logger.log(
        `WebRTC connect response from ${userInfo.userCode} to ${data.to}: ${data.accepted}`,
      );
    } else {
      this.sendToClient(client.id, 'webrtc:response', {
        type: 'ERROR',
        message: 'Receiver not online',
        to: data.to,
      });
    }
  }
}
