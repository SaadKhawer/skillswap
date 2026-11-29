import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import { MessagingService } from './messaging.service';
import { NotificationsService } from '../notifications/notifications.service';

@WebSocketGateway({
  namespace: '/ws',
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  },
})
export class MessagingGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(MessagingGateway.name);
  private readonly onlineSockets = new Map<string, Set<string>>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly messagingService: MessagingService,
    private readonly notificationsService: NotificationsService,
  ) {}

  afterInit() {
    this.notificationsService.registerEmitter((userId, notification) => {
      this.server?.to(`user:${userId}`).emit('notification:new', notification);
    });
    this.logger.log('WebSocket Gateway initialized on /ws');
  }

  disconnectUser(userId: string) {
    const sockets = this.onlineSockets.get(userId);
    if (!sockets) return;
    for (const socketId of sockets) {
      this.server?.in(socketId).disconnectSockets(true);
    }
    this.onlineSockets.delete(userId);
    this.server?.emit('user:offline', { userId });
  }

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify<{ sub: string }>(token, {
        secret: this.configService.get('JWT_SECRET'),
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, status: true },
      });

      if (!user || user.status !== 'ACTIVE') {
        client.disconnect();
        return;
      }

      client.data.userId = user.id;
      client.join(`user:${user.id}`);

      const existing = this.onlineSockets.get(user.id) ?? new Set<string>();
      const wasOffline = existing.size === 0;
      existing.add(client.id);
      this.onlineSockets.set(user.id, existing);

      // Send current online user IDs to the newly connected client
      client.emit('presence:list', Array.from(this.onlineSockets.keys()));

      if (wasOffline) {
        this.server.emit('user:online', { userId: user.id });
      }
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.userId as string | undefined;
    if (!userId) return;

    const sockets = this.onlineSockets.get(userId);
    if (sockets) {
      sockets.delete(client.id);
      if (sockets.size === 0) {
        this.onlineSockets.delete(userId);
        this.server.emit('user:offline', { userId });
      }
    }
  }

  @SubscribeMessage('conversation:join')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userId = client.data.userId as string | undefined;
    if (!userId || !data?.conversationId) return { ok: false };

    try {
      await this.messagingService.assertParticipant(userId, data.conversationId);
      client.join(`conv:${data.conversationId}`);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Forbidden' };
    }
  }

  @SubscribeMessage('message:send')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; content: string },
  ) {
    const userId = client.data.userId as string | undefined;
    if (!userId || !data?.conversationId || !data?.content) {
      return { ok: false, error: 'Invalid payload' };
    }

    try {
      const { message, recipientIds } = await this.messagingService.sendMessage(
        userId,
        data.conversationId,
        data.content,
      );

      // Emit to conversation room and each participant's personal room
      this.server.to(`conv:${data.conversationId}`).emit('message:new', message);
      for (const rid of recipientIds) {
        this.server.to(`user:${rid}`).emit('message:new', message);

        const senderName = message.sender?.profile
          ? `${message.sender.profile.firstName} ${message.sender.profile.lastName}`.trim()
          : 'A student';

        await this.notificationsService.createAndEmit({
          userId: rid,
          type: 'NEW_MESSAGE',
          title: `New message from ${senderName}`,
          content: message.content.slice(0, 120),
          referenceId: data.conversationId,
          referenceType: 'CONVERSATION',
        });
      }

      return { ok: true, message };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Failed to send message' };
    }
  }

  @SubscribeMessage('conversation:read')
  async handleMarkRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userId = client.data.userId as string | undefined;
    if (!userId || !data?.conversationId) return { ok: false };

    try {
      const res = await this.messagingService.markAsRead(userId, data.conversationId);
      this.server.to(`conv:${data.conversationId}`).emit('conversation:read', res);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  }

  @SubscribeMessage('typing:start')
  async handleTypingStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userId = client.data.userId as string | undefined;
    if (!userId || !data?.conversationId) return;
    client.to(`conv:${data.conversationId}`).emit('typing:start', {
      conversationId: data.conversationId,
      userId,
    });
  }

  @SubscribeMessage('typing:stop')
  async handleTypingStop(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userId = client.data.userId as string | undefined;
    if (!userId || !data?.conversationId) return;
    client.to(`conv:${data.conversationId}`).emit('typing:stop', {
      conversationId: data.conversationId,
      userId,
    });
  }
}

