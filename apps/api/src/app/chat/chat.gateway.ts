import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ChatService } from './chat.service';
import { Logger } from '@nestjs/common';

interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
    role: 'USER' | 'ADMIN';
  };
}

@WebSocketGateway({
  namespace: '/chat',
  cors: {
    origin: 'http://localhost:4200',
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly chatService: ChatService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      client.data = { userId: payload.sub, role: payload.role };

      if (payload.role === 'ADMIN') {
        client.join('admin-room');
      } else {
        // Auto-join user's own chat room
        const room = await this.chatService.getOrCreateRoom(payload.sub);
        client.join(`room:${room.id}`);
        client.emit('roomJoined', { roomId: room.id });
      }

      this.logger.log(`Client connected: ${payload.sub} (${payload.role})`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (client.data?.userId) {
      this.logger.log(`Client disconnected: ${client.data.userId}`);
    }
  }

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { roomId: string },
  ) {
    if (client.data.role !== 'ADMIN') return;
    client.join(`room:${data.roomId}`);

    // Mark messages as read by admin
    const updated = await this.chatService.markAsRead(data.roomId, 'ADMIN');
    if (updated.messageIds.length) {
      this.server.to(`room:${data.roomId}`).emit('messagesRead', {
        roomId: data.roomId,
        messageIds: updated.messageIds,
        readAt: updated.readAt,
      });
    }
    const room = await this.chatService.getRoomById(data.roomId);
    if (room) {
      client.emit('unreadUpdate', { roomId: data.roomId, unreadByAdmin: 0 });
    }
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { roomId: string },
  ) {
    if (client.data.role !== 'ADMIN') return;
    client.leave(`room:${data.roomId}`);
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { roomId: string; content: string },
  ) {
    if (!data.content?.trim()) return;

    const message = await this.chatService.saveMessage(
      data.roomId,
      client.data.userId,
      client.data.role,
      data.content.trim(),
    );

    // Emit to room participants
    this.server.to(`room:${data.roomId}`).emit('newMessage', message);

    await this.markDeliveredIfRecipientOnline(data.roomId, message.id, client.data.role);

    // Notify admin room for list updates
    const room = await this.chatService.getRoomById(data.roomId);
    this.server.to('admin-room').emit('roomUpdated', room);
  }

  @SubscribeMessage('markRead')
  async handleMarkRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { roomId: string },
  ) {
    const updated = await this.chatService.markAsRead(data.roomId, client.data.role);
    const room = await this.chatService.getRoomById(data.roomId);
    if (room) {
      this.server.to('admin-room').emit('roomUpdated', room);
      this.server.to(`room:${data.roomId}`).emit('unreadUpdate', {
        roomId: data.roomId,
        unreadByAdmin: room.unreadByAdmin,
        unreadByUser: room.unreadByUser,
      });
    }

    if (updated.messageIds.length) {
      this.server.to(`room:${data.roomId}`).emit('messagesRead', {
        roomId: data.roomId,
        messageIds: updated.messageIds,
        readAt: updated.readAt,
      });
    }
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { roomId: string },
  ) {
    client
      .to(`room:${data.roomId}`)
      .emit('userTyping', { roomId: data.roomId, role: client.data.role, userId: client.data.userId });
  }

  /** Called from ChatController after file upload to broadcast the message */
  async emitNewMessage(roomId: string, message: any, room: any, senderRole: 'USER' | 'ADMIN') {
    this.server.to(`room:${roomId}`).emit('newMessage', message);
    await this.markDeliveredIfRecipientOnline(roomId, message.id, senderRole);
    this.server.to('admin-room').emit('roomUpdated', room);
  }

  private async markDeliveredIfRecipientOnline(
    roomId: string,
    messageId: string,
    senderRole: 'USER' | 'ADMIN',
  ): Promise<void> {
    const isRecipientOnline = senderRole === 'USER'
      ? this.isAnyAdminOnline()
      : this.isAnyUserInRoomOnline(roomId);

    if (!isRecipientOnline) return;

    const updated = await this.chatService.markMessageDelivered(messageId);
    if (!updated?.deliveredAt) return;

    this.server.to(`room:${roomId}`).emit('messageStatusUpdated', {
      messageId,
      deliveredAt: updated.deliveredAt,
    });
  }

  private isAnyAdminOnline(): boolean {
    return (this.server.sockets.adapter.rooms.get('admin-room')?.size ?? 0) > 0;
  }

  private isAnyUserInRoomOnline(roomId: string): boolean {
    const room = this.server.sockets.adapter.rooms.get(`room:${roomId}`);
    if (!room?.size) return false;

    for (const socketId of room) {
      const socket = this.server.sockets.sockets.get(socketId) as AuthenticatedSocket | undefined;
      if (socket?.data?.role === 'USER') {
        return true;
      }
    }

    return false;
  }
}
