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

  @SubscribeMessage('session:join')
  async handleJoinSession(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string },
  ) {
    const userId = client.data.userId as string | undefined;
    if (!userId || !data?.sessionId) return { ok: false };

    const session = await this.prisma.session.findUnique({
      where: { id: data.sessionId },
      select: {
        id: true,
        teacherId: true,
        learnerId: true,
        collaborativeNotes: true,
        notesLanguage: true,
        notesUpdatedAt: true,
      },
    });

    if (!session || (session.teacherId !== userId && session.learnerId !== userId)) {
      return { ok: false, error: 'Forbidden' };
    }

    client.join(`session:${data.sessionId}`);
    return {
      ok: true,
      collaborativeNotes: session.collaborativeNotes ?? '',
      notesLanguage: session.notesLanguage ?? 'markdown',
      notesUpdatedAt: session.notesUpdatedAt,
    };
  }

  @SubscribeMessage('session:notes_change')
  async handleSessionNotesChange(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: { sessionId: string; collaborativeNotes: string; notesLanguage?: string },
  ) {
    const userId = client.data.userId as string | undefined;
    if (!userId || !data?.sessionId || typeof data.collaborativeNotes !== 'string') {
      return { ok: false };
    }

    const session = await this.prisma.session.findUnique({
      where: { id: data.sessionId },
      select: { id: true, teacherId: true, learnerId: true, notesLanguage: true },
    });

    if (!session || (session.teacherId !== userId && session.learnerId !== userId)) {
      return { ok: false, error: 'Forbidden' };
    }

    const allowedLanguages = new Set(['markdown', 'javascript', 'python', 'sql', 'html']);
    const nextLanguage =
      data.notesLanguage && allowedLanguages.has(data.notesLanguage)
        ? data.notesLanguage
        : session.notesLanguage;

    const updated = await this.prisma.session.update({
      where: { id: session.id },
      data: {
        collaborativeNotes: data.collaborativeNotes.slice(0, 50000),
        notesLanguage: nextLanguage,
        notesUpdatedAt: new Date(),
      },
      select: {
        id: true,
        collaborativeNotes: true,
        notesLanguage: true,
        notesUpdatedAt: true,
      },
    });

    client.to(`session:${data.sessionId}`).emit('session:notes_updated', {
      sessionId: data.sessionId,
      collaborativeNotes: updated.collaborativeNotes,
      notesLanguage: updated.notesLanguage,
      notesUpdatedAt: updated.notesUpdatedAt,
      updatedBy: userId,
    });

    return { ok: true, notesUpdatedAt: updated.notesUpdatedAt };
  }

  private async findAuthorizedSession(userId: string, sessionId: string) {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true, teacherId: true, learnerId: true, whiteboardData: true },
    });
    if (!session || (session.teacherId !== userId && session.learnerId !== userId)) {
      return null;
    }
    return session;
  }

  @SubscribeMessage('whiteboard:join')
  async handleJoinWhiteboard(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string },
  ) {
    const userId = client.data.userId as string | undefined;
    if (!userId || !data?.sessionId) return { ok: false };

    const session = await this.findAuthorizedSession(userId, data.sessionId);
    if (!session) return { ok: false, error: 'Forbidden' };

    client.join(`whiteboard:${data.sessionId}`);
    return {
      ok: true,
      strokes: Array.isArray(session.whiteboardData) ? session.whiteboardData : [],
    };
  }

  @SubscribeMessage('whiteboard:sync')
  async handleWhiteboardSync(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string; strokes: Array<Record<string, any>> },
  ) {
    const userId = client.data.userId as string | undefined;
    if (!userId || !data?.sessionId || !Array.isArray(data.strokes)) return { ok: false };

    const session = await this.findAuthorizedSession(userId, data.sessionId);
    if (!session) return { ok: false, error: 'Forbidden' };

    const trimmed = data.strokes.slice(0, 2000);
    await this.prisma.session.update({
      where: { id: session.id },
      data: { whiteboardData: trimmed as any },
    });

    client.to(`whiteboard:${data.sessionId}`).emit('whiteboard:updated', {
      sessionId: data.sessionId,
      strokes: trimmed,
      updatedBy: userId,
    });

    return { ok: true };
  }
}

