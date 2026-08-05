import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatMessage } from './entities/message.entity';
import { WebSocketGatewayService } from './websocket.gateway';
import { MessageService } from './services/message.service';
import { ChatController } from './chat.controller';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChatMessage]),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1d' },
    }),
  ],
  controllers: [ChatController],
  providers: [WebSocketGatewayService, MessageService],
  exports: [WebSocketGatewayService, MessageService],
})
export class WebSocketModule implements OnModuleInit {
  constructor(private readonly messageService: MessageService) {}

  async onModuleInit() {
    await this.messageService.ensureTables();
  }
}