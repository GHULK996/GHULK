import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChatRoom } from './entities/chat-room.entity';
import { ChatMessage } from './entities/chat-message.entity';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(ChatRoom)
    private readonly roomRepo: Repository<ChatRoom>,
    @InjectRepository(ChatMessage)
    private readonly messageRepo: Repository<ChatMessage>,
  ) {}

  async getOrCreateRoom(userId: string): Promise<ChatRoom> {
    let room = await this.roomRepo.findOne({
      where: { userId },
      relations: ['user'],
    });
    if (!room) {
      room = this.roomRepo.create({ userId });
      room = await this.roomRepo.save(room);
      room = await this.roomRepo.findOne({
        where: { id: room.id },
        relations: ['user'],
      });
    }
    return room;
  }

  async getRoomsForAdmin(search?: string): Promise<ChatRoom[]> {
    const qb = this.roomRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.user', 'u')
      .orderBy('r.lastMessageAt', 'DESC', 'NULLS LAST');

    const term = search?.trim();
    if (term) {
      qb.andWhere(
        "(LOWER(u.firstName) LIKE :term OR LOWER(u.lastName) LIKE :term OR LOWER((u.firstName || ' ' || u.lastName)) LIKE :term OR LOWER(u.email) LIKE :term)",
        { term: `%${term.toLowerCase()}%` },
      );
    }

    return qb.getMany();
  }

  async getMessages(
    roomId: string,
    limit = 50,
    before?: string,
  ): Promise<ChatMessage[]> {
    const qb = this.messageRepo
      .createQueryBuilder('m')
      .where('m.roomId = :roomId', { roomId })
      .orderBy('m.createdAt', 'DESC')
      .take(limit);

    if (before) {
      qb.andWhere('m.createdAt < (SELECT cm."createdAt" FROM chat_message cm WHERE cm.id = :before)', { before });
    }

    const messages = await qb.getMany();
    return messages.reverse();
  }

  async saveMessage(
    roomId: string,
    senderId: string,
    senderRole: 'USER' | 'ADMIN',
    content: string | null,
    file?: { fileName: string; fileUrl: string; fileType: string; fileSize: number },
  ): Promise<ChatMessage> {
    const message = this.messageRepo.create({
      roomId,
      senderId,
      senderRole,
      content,
      fileName: file?.fileName ?? null,
      fileUrl: file?.fileUrl ?? null,
      fileType: file?.fileType ?? null,
      fileSize: file?.fileSize ?? null,
    });
    const saved = await this.messageRepo.save(message);

    // Update room metadata
    const previewText = content
      ? content.substring(0, 200)
      : file?.fileName
        ? `📎 ${file.fileName}`
        : '';

    const update: Partial<ChatRoom> = {
      lastMessageText: previewText,
      lastMessageAt: saved.createdAt,
    };

    if (senderRole === 'USER') {
      await this.roomRepo
        .createQueryBuilder()
        .update(ChatRoom)
        .set({ ...update, unreadByAdmin: () => '"unreadByAdmin" + 1' })
        .where('id = :roomId', { roomId })
        .execute();
    } else {
      await this.roomRepo
        .createQueryBuilder()
        .update(ChatRoom)
        .set({ ...update, unreadByUser: () => '"unreadByUser" + 1' })
        .where('id = :roomId', { roomId })
        .execute();
    }

    return saved;
  }

  async markMessageDelivered(messageId: string): Promise<ChatMessage | null> {
    await this.messageRepo
      .createQueryBuilder()
      .update(ChatMessage)
      .set({ deliveredAt: () => 'CURRENT_TIMESTAMP' })
      .where('id = :messageId', { messageId })
      .andWhere('"deliveredAt" IS NULL')
      .execute();

    return this.messageRepo.findOne({ where: { id: messageId } });
  }

  async markAsRead(
    roomId: string,
    role: 'USER' | 'ADMIN',
  ): Promise<{ messageIds: string[]; readAt: Date | null }> {
    if (role === 'USER') {
      await this.roomRepo.update(roomId, { unreadByUser: 0 });
    } else {
      await this.roomRepo.update(roomId, { unreadByAdmin: 0 });
    }

    const result = await this.messageRepo
      .createQueryBuilder()
      .update(ChatMessage)
      .set({
        deliveredAt: () => 'COALESCE("deliveredAt", CURRENT_TIMESTAMP)',
        readAt: () => 'CURRENT_TIMESTAMP',
      })
      .where('"roomId" = :roomId', { roomId })
      .andWhere('"senderRole" <> :role', { role })
      .andWhere('"readAt" IS NULL')
      .returning(['id', 'readAt'])
      .execute();

    const rows = (result.raw ?? []) as Array<{ id: string; readAt: Date }>;
    return {
      messageIds: rows.map((r) => r.id),
      readAt: rows.length ? rows[0].readAt : null,
    };
  }

  async getUnreadCountForUser(userId: string): Promise<number> {
    const room = await this.roomRepo.findOne({ where: { userId } });
    return room?.unreadByUser ?? 0;
  }

  async getTotalUnreadForAdmin(): Promise<number> {
    const result = await this.roomRepo
      .createQueryBuilder('r')
      .select('COALESCE(SUM(r.unreadByAdmin), 0)', 'total')
      .getRawOne();
    return parseInt(result.total, 10);
  }

  async getRoomById(roomId: string): Promise<ChatRoom | null> {
    return this.roomRepo.findOne({
      where: { id: roomId },
      relations: ['user'],
    });
  }
}
