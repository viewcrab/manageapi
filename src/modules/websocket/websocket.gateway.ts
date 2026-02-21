import {
  WebSocketGateway,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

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

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class WebSocketGatewayService
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private logger = new Logger('WebSocketGateway');
  private connectedClients: Map<string, Socket> = new Map();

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

    // 广播消息给所有客户端
    const broadcastMessage: ReplyMessageData = {
      from: client.id,
      message: data.message || '',
      timestamp: new Date().toISOString(),
    };
    this.server.emit('message', broadcastMessage);

    // 也可以只回复发送者
    const replyMessage: ReplyMessageData = {
      from: 'server',
      message: `Server received: ${data.message || ''}`,
      timestamp: new Date().toISOString(),
    };
    client.emit('message', replyMessage);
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
}
