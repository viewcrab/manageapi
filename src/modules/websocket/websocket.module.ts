import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatMessage } from './entities/message.entity';
import { ChatGroup } from './entities/chat-group.entity';
import { ChatGroupMember } from './entities/chat-group-member.entity';
import { WebSocketGatewayService } from './websocket.gateway';
import { MessageService } from './services/message.service';
import { GroupChatService } from './services/group.service';
import { GroupChatRepository } from './services/group-chat.repository';
import { ChatController } from './chat.controller';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChatMessage, ChatGroup, ChatGroupMember]),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1d' },
    }),
  ],
  controllers: [ChatController],
  providers: [
    WebSocketGatewayService,
    MessageService,
    GroupChatService,
    GroupChatRepository,
  ],
  exports: [WebSocketGatewayService, MessageService, GroupChatService],
})
export class WebSocketModule implements OnModuleInit {
  constructor(
    private readonly messageService: MessageService,
    private readonly groupChatService: GroupChatService,
  ) {}

  async onModuleInit() {
    await this.messageService.ensureTables();
    await this.groupChatService.ensureGroupTables();
  }
}
