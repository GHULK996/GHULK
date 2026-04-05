import { Injectable, inject, signal, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { io, Socket } from 'socket.io-client';
import { AuthService } from './auth.service';
import { ChatRoom, ChatMessage } from '../models/chat.model';

const API = 'http://localhost:3000/api/chat';

@Injectable({ providedIn: 'root' })
export class ChatService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private socket: Socket | null = null;

  readonly connected = signal(false);
  readonly messages = signal<ChatMessage[]>([]);
  readonly rooms = signal<ChatRoom[]>([]);
  readonly unreadCount = signal(0);
  readonly typingIndicator = signal<{ roomId: string; role: string } | null>(null);
  readonly currentRoomId = signal<string | null>(null);

  private typingTimeout: ReturnType<typeof setTimeout> | null = null;

  connect(): void {
    if (this.socket?.connected) return;

    const token = this.authService.getToken();
    if (!token) return;

    this.socket = io('http://localhost:3000/chat', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => {
      this.connected.set(true);
      this.loadUnreadCount();
    });

    this.socket.on('disconnect', () => {
      this.connected.set(false);
    });

    this.socket.on('roomJoined', (data: { roomId: string }) => {
      this.currentRoomId.set(data.roomId);
    });

    this.socket.on('newMessage', (message: ChatMessage) => {
      this.messages.update(msgs => [...msgs, message]);

      // If not the sender, update unread
      const currentUser = this.authService.currentUser();
      if (currentUser && message.senderId !== currentUser.id) {
        this.loadUnreadCount();
      }
    });

    this.socket.on('messageStatusUpdated', (data: { messageId: string; deliveredAt?: string; readAt?: string }) => {
      this.messages.update(msgs =>
        msgs.map(m =>
          m.id === data.messageId
            ? {
                ...m,
                deliveredAt: data.deliveredAt ?? m.deliveredAt,
                readAt: data.readAt ?? m.readAt,
              }
            : m,
        ),
      );
    });

    this.socket.on('messagesRead', (data: { roomId: string; messageIds: string[]; readAt: string }) => {
      if (!data.messageIds?.length) return;
      const ids = new Set(data.messageIds);
      this.messages.update(msgs =>
        msgs.map(m =>
          ids.has(m.id)
            ? {
                ...m,
                deliveredAt: m.deliveredAt ?? data.readAt,
                readAt: data.readAt,
              }
            : m,
        ),
      );
    });

    this.socket.on('roomUpdated', (room: ChatRoom) => {
      this.rooms.update(rooms => {
        const idx = rooms.findIndex(r => r.id === room.id);
        let updated: ChatRoom[];
        if (idx >= 0) {
          updated = [...rooms];
          updated[idx] = room;
        } else {
          updated = [room, ...rooms];
        }
        // Sort by lastMessageAt desc
        return updated.sort((a, b) => {
          if (!a.lastMessageAt) return 1;
          if (!b.lastMessageAt) return -1;
          return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
        });
      });
    });

    this.socket.on('unreadUpdate', (data: { roomId: string; unreadByAdmin: number; unreadByUser: number }) => {
      this.rooms.update(rooms =>
        rooms.map(r =>
          r.id === data.roomId
            ? { ...r, unreadByAdmin: data.unreadByAdmin, unreadByUser: data.unreadByUser }
            : r,
        ),
      );
      this.loadUnreadCount();
    });

    this.socket.on('userTyping', (data: { roomId: string; role: string; userId: string }) => {
      const currentUser = this.authService.currentUser();
      if (currentUser && data.userId !== currentUser.id) {
        this.typingIndicator.set(data);
        if (this.typingTimeout) clearTimeout(this.typingTimeout);
        this.typingTimeout = setTimeout(() => this.typingIndicator.set(null), 2000);
      }
    });
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
    this.connected.set(false);
    this.messages.set([]);
    this.rooms.set([]);
    this.currentRoomId.set(null);
  }

  ngOnDestroy(): void {
    this.disconnect();
  }

  sendMessage(roomId: string, content: string): void {
    this.socket?.emit('sendMessage', { roomId, content });
  }

  joinRoom(roomId: string): void {
    this.socket?.emit('joinRoom', { roomId });
  }

  leaveRoom(roomId: string): void {
    this.socket?.emit('leaveRoom', { roomId });
  }

  markRead(roomId: string): void {
    this.socket?.emit('markRead', { roomId });
  }

  sendTyping(roomId: string): void {
    this.socket?.emit('typing', { roomId });
  }

  // ── REST methods ─────────────────────────────────────────────────

  getMyRoom() {
    return this.http.get<ChatRoom>(`${API}/my-room`);
  }

  getRooms(search?: string) {
    const params: Record<string, string> = {};
    if (search?.trim()) params['search'] = search.trim();
    return this.http.get<ChatRoom[]>(`${API}/rooms`, { params });
  }

  getMessages(roomId: string, limit = 50, before?: string) {
    const params: Record<string, string> = { limit: String(limit) };
    if (before) params['before'] = before;
    return this.http.get<ChatMessage[]>(`${API}/rooms/${roomId}/messages`, { params });
  }

  uploadFile(roomId: string, file: File, content?: string) {
    const formData = new FormData();
    formData.append('file', file);
    if (content) formData.append('content', content);
    return this.http.post<ChatMessage>(`${API}/rooms/${roomId}/upload`, formData);
  }

  loadUnreadCount(): void {
    this.http.get<{ count: number }>(`${API}/unread-count`).subscribe({
      next: (res) => this.unreadCount.set(res.count),
    });
  }
}
