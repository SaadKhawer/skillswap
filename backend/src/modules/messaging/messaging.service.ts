import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { ExchangeRequestStatus } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';

const PUBLIC_USER_SELECT = {
  id: true,
  role: true,
  status: true,
  profile: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      avatar: true,
      university: true,
      department: true,
    },
  },
};

@Injectable()
export class MessagingService {
  constructor(private readonly prisma: PrismaService) {}

  async assertParticipant(userId: string, conversationId: string) {
    const participant = await this.prisma.conversationParticipant.findUnique({
      where: {
        userId_conversationId: { userId, conversationId },
      },
    });

    if (!participant) {
      throw new ForbiddenException('You do not have access to this conversation');
    }

    return participant;
  }

  async getOrCreateConversation(userId: string, participantId: string) {
    if (userId === participantId) {
      throw new BadRequestException('You cannot start a conversation with yourself');
    }

    const otherUser = await this.prisma.user.findUnique({
      where: { id: participantId },
      select: PUBLIC_USER_SELECT,
    });

    if (!otherUser || otherUser.status !== 'ACTIVE') {
      throw new NotFoundException('Student not found or inactive');
    }

    // Check if an existing 1-on-1 conversation already exists between them
    const existing = await this.prisma.conversation.findFirst({
      where: {
        AND: [
          { participants: { some: { userId } } },
          { participants: { some: { userId: participantId } } },
        ],
      },
      include: {
        participants: {
          include: { user: { select: PUBLIC_USER_SELECT } },
        },
      },
    });

    if (existing) {
      return this.formatConversation(existing, userId);
    }

    // Enforce exchange-partner access restriction for new conversations
    const hasExchange = await this.prisma.exchangeRequest.findFirst({
      where: {
        OR: [
          { senderId: userId, receiverId: participantId },
          { senderId: participantId, receiverId: userId },
        ],
        status: {
          in: [
            ExchangeRequestStatus.PENDING,
            ExchangeRequestStatus.ACCEPTED,
            ExchangeRequestStatus.COMPLETED,
          ],
        },
      },
    });

    if (!hasExchange) {
      throw new ForbiddenException(
        'You can only start conversations with students you have an active or pending skill exchange with',
      );
    }

    const created = await this.prisma.executeInTransaction(async (tx) => {
      return tx.conversation.create({
        data: {
          participants: {
            create: [{ userId }, { userId: participantId }],
          },
        },
        include: {
          participants: {
            include: { user: { select: PUBLIC_USER_SELECT } },
          },
        },
      });
    });

    return this.formatConversation(created, userId);
  }

  async getMyConversations(userId: string) {
    const conversations = await this.prisma.conversation.findMany({
      where: {
        participants: { some: { userId } },
      },
      include: {
        participants: {
          include: { user: { select: PUBLIC_USER_SELECT } },
        },
        messages: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: { select: PUBLIC_USER_SELECT },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const formatted = await Promise.all(
      conversations.map((conv) => this.formatConversation(conv, userId)),
    );

    return formatted;
  }

  private async formatConversation(conv: any, currentUserId: string) {
    const myParticipant = conv.participants.find((p: any) => p.userId === currentUserId);
    const otherParticipant = conv.participants.find((p: any) => p.userId !== currentUserId);

    const unreadCount = await this.prisma.message.count({
      where: {
        conversationId: conv.id,
        senderId: { not: currentUserId },
        deletedAt: null,
        ...(myParticipant?.lastReadAt
          ? { createdAt: { gt: myParticipant.lastReadAt } }
          : {}),
      },
    });

    return {
      id: conv.id,
      createdAt: conv.createdAt,
      updatedAt: conv.updatedAt,
      otherUser: otherParticipant?.user ?? null,
      otherLastReadAt: otherParticipant?.lastReadAt ?? null,
      myLastReadAt: myParticipant?.lastReadAt ?? null,
      lastMessage: conv.messages?.[0] ?? null,
      unreadCount,
    };
  }

  async getMessages(userId: string, conversationId: string, page = 1, limit = 50) {
    await this.assertParticipant(userId, conversationId);

    const skip = (page - 1) * limit;

    const [messagesDesc, total, participants] = await Promise.all([
      this.prisma.message.findMany({
        where: { conversationId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          sender: { select: PUBLIC_USER_SELECT },
        },
      }),
      this.prisma.message.count({
        where: { conversationId, deletedAt: null },
      }),
      this.prisma.conversationParticipant.findMany({
        where: { conversationId },
        select: { userId: true, lastReadAt: true },
      }),
    ]);

    const otherParticipant = participants.find((p) => p.userId !== userId);

    return {
      data: messagesDesc.reverse(),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      otherLastReadAt: otherParticipant?.lastReadAt ?? null,
    };
  }

  async sendMessage(userId: string, conversationId: string, content: string) {
    const trimmed = content.trim();
    if (!trimmed) {
      throw new BadRequestException('Message content cannot be empty');
    }

    await this.assertParticipant(userId, conversationId);

    return this.prisma.executeInTransaction(async (tx) => {
      const now = new Date();

      const sender = await tx.user.findUnique({
        where: { id: userId },
        select: { status: true },
      });
      if (!sender || sender.status !== 'ACTIVE') {
        throw new ForbiddenException('Your account is suspended or deactivated');
      }

      const otherParticipants = await tx.conversationParticipant.findMany({
        where: {
          conversationId,
          userId: { not: userId },
        },
        include: {
          user: { select: { id: true, status: true } },
        },
      });

      if (otherParticipants.some((p) => p.user.status !== 'ACTIVE')) {
        throw new ForbiddenException('Cannot send messages to a suspended or deactivated user');
      }

      const message = await tx.message.create({
        data: {
          conversationId,
          senderId: userId,
          content: trimmed,
        },
        include: {
          sender: { select: PUBLIC_USER_SELECT },
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: { lastActiveAt: now },
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: now },
      });

      await tx.conversationParticipant.update({
        where: { userId_conversationId: { userId, conversationId } },
        data: { lastReadAt: now },
      });

      return {
        message,
        recipientIds: otherParticipants.map((p) => p.userId),
      };
    });
  }

  async markAsRead(userId: string, conversationId: string) {
    await this.assertParticipant(userId, conversationId);
    const now = new Date();

    await this.prisma.conversationParticipant.update({
      where: { userId_conversationId: { userId, conversationId } },
      data: { lastReadAt: now },
    });

    return { conversationId, userId, lastReadAt: now.toISOString() };
  }
}

