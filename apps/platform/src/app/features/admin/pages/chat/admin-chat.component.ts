import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  ViewChild,
  ElementRef,
  AfterViewChecked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { MessageService } from 'primeng/api';
import { ChatService } from '../../../../core/services/chat.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ChatRoom, ChatMessage, isImageFile, formatFileSize } from '../../../../core/models/chat.model';

const ALLOWED_TYPES = [
  'image/png', 'image/jpeg', 'image/webp', 'image/gif',
  'application/pdf', 'text/csv',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
const MAX_SIZE = 10 * 1024 * 1024;

@Component({
  selector: 'app-admin-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule],
  templateUrl: './admin-chat.component.html',
  styleUrls: ['./admin-chat.component.scss'],
})
export class AdminChatComponent implements OnInit, OnDestroy, AfterViewChecked {
  private readonly chatService = inject(ChatService);
  private readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);

  @ViewChild('messagesContainer') messagesContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  activeRoom = signal<ChatRoom | null>(null);
  messageText = '';
  searchTerm = '';
  uploading = signal(false);
  pendingFile = signal<File | null>(null);
  copiedMessageId = signal<string | null>(null);
  private shouldScroll = false;
  private previousRoomId: string | null = null;
  private copyTimeout: ReturnType<typeof setTimeout> | null = null;
  private searchTimeout: ReturnType<typeof setTimeout> | null = null;

  get rooms() { return this.chatService.rooms; }
  get messages() { return this.chatService.messages; }
  get typingIndicator() { return this.chatService.typingIndicator; }

  isImageFile = isImageFile;
  formatFileSize = formatFileSize;

  ngOnInit(): void {
    this.chatService.connect();
    this.loadRooms();
  }

  ngOnDestroy(): void {
    if (this.searchTimeout) clearTimeout(this.searchTimeout);
    if (this.copyTimeout) clearTimeout(this.copyTimeout);
    this.chatService.disconnect();
  }

  onSearchChange(value: string): void {
    this.searchTerm = value;
    if (this.searchTimeout) clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => this.loadRooms(), 250);
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll && this.messagesContainer) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  selectRoom(room: ChatRoom): void {
    if (this.previousRoomId) {
      this.chatService.leaveRoom(this.previousRoomId);
    }
    this.activeRoom.set(room);
    this.previousRoomId = room.id;
    this.chatService.messages.set([]);
    this.chatService.joinRoom(room.id);
    this.chatService.markRead(room.id);

    this.chatService.getMessages(room.id).subscribe({
      next: (msgs) => {
        this.chatService.messages.set(msgs);
        this.shouldScroll = true;
      },
    });
  }

  sendMessage(): void {
    const room = this.activeRoom();
    if (!room) return;

    const file = this.pendingFile();
    const text = this.messageText.trim();

    if (file) {
      this.uploading.set(true);
      this.chatService.uploadFile(room.id, file, text || undefined).subscribe({
        next: () => {
          this.uploading.set(false);
          this.pendingFile.set(null);
          this.messageText = '';
          this.shouldScroll = true;
        },
        error: () => {
          this.uploading.set(false);
          this.messageService.add({ severity: 'error', summary: 'Upload failed' });
        },
      });
      return;
    }

    if (!text) return;
    this.chatService.sendMessage(room.id, text);
    this.messageText = '';
    this.shouldScroll = true;
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
    const room = this.activeRoom();
    if (room) {
      this.chatService.sendTyping(room.id);
    }
  }

  triggerFileInput(): void {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';

    if (!ALLOWED_TYPES.includes(file.type)) {
      this.messageService.add({ severity: 'warn', summary: 'File type not supported' });
      return;
    }
    if (file.size > MAX_SIZE) {
      this.messageService.add({ severity: 'warn', summary: 'File must be under 10 MB' });
      return;
    }
    this.pendingFile.set(file);
  }

  removePendingFile(): void {
    this.pendingFile.set(null);
  }

  copyMessage(msg: ChatMessage): void {
    const text = msg.content || msg.fileName || '';
    navigator.clipboard.writeText(text).then(() => {
      if (this.copyTimeout) clearTimeout(this.copyTimeout);
      this.copiedMessageId.set(msg.id);
      this.copyTimeout = setTimeout(() => this.copiedMessageId.set(null), 1500);
    });
  }

  getFileIcon(fileType: string | null): string {
    if (!fileType) return 'pi-file';
    if (fileType === 'application/pdf') return 'pi-file-pdf';
    if (fileType.includes('spreadsheet') || fileType === 'text/csv') return 'pi-file-excel';
    return 'pi-file';
  }

  isOwnMessage(msg: ChatMessage): boolean {
    const u = this.authService.currentUser();
    return !!u && msg.senderId === u.id;
  }

  getMessageStatus(msg: ChatMessage): 'sent' | 'delivered' | 'read' {
    if (msg.readAt) return 'read';
    if (msg.deliveredAt) return 'delivered';
    return 'sent';
  }

  trackMessage(_index: number, msg: ChatMessage): string {
    return msg.id;
  }

  trackRoom(_index: number, room: ChatRoom): string {
    return room.id;
  }

  getUserName(room: ChatRoom): string {
    return room.user ? `${room.user.firstName} ${room.user.lastName}` : 'Unknown';
  }

  getUserInitials(room: ChatRoom): string {
    return room.user ? `${room.user.firstName[0]}${room.user.lastName[0]}` : '?';
  }

  formatTime(dateStr: string | null): string {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'now';
    if (diffMins < 60) return `${diffMins}m`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h`;
    return d.toLocaleDateString();
  }

  private loadRooms(): void {
    this.chatService.getRooms(this.searchTerm).subscribe({
      next: (rooms) => this.chatService.rooms.set(rooms),
    });
  }

  private scrollToBottom(): void {
    try {
      const el = this.messagesContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
    } catch { /* noop */ }
  }
}
