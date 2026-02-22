import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { WebSocketGatewayService } from './websocket.gateway';
import { ChatMessage } from './entities/message.entity';
import { MessageService } from './services/message.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChatMessage]),
    JwtModule.register({
      secret: process.env.JWT_SECRET as string,
      signOptions: {
        expiresIn: '1h',
      },
    }),
  ],
  providers: [WebSocketGatewayService, MessageService],
  exports: [WebSocketGatewayService, MessageService],
})
export class WebSocketModule { }
