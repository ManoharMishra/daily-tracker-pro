import {
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { ConfigService } from '../config/config.service';

@WebSocketGateway({
  cors: {
    origin: (origin, callback) => {
      callback(null, origin);
    },
  },
})
export class AppGateway {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly configService: ConfigService) {}

  @SubscribeMessage('ping')
  handlePing(@MessageBody() data: unknown): string {
    return 'pong';
  }
}