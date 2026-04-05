import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  ElementRef,
  ViewChild,
  AfterViewChecked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { MessageService } from 'primeng/api';
import { ChatService } from '../../../core/services/chat.service';
import { AuthService } from '../../../core/services/auth.service';
import { ChatMessage, isImageFile, formatFileSize } from '../../../core/models/chat.model';

const ALLOWED_TYPES = [
  'image/png', 'image/jpeg', 'image/webp', 'image/gif',
  'application/pdf', 'text/csv',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
const MAX_SIZE = 10 * 1024 * 1024;

@Component({
  selector: 'app-chat-widget',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule],
  templateUrl: './chat-widget.component.html',
  styleUrls: ['./chat-widget.component.scss'],
})
export class ChatWidgetComponent implements OnInit, OnDestroy, AfterViewChecked {
  private readonly chatService = inject(ChatService);
  private readonly authService = inject(AuthService);
  private readonly messageService = inject(MessageService);

  @ViewChild('messagesContainer') messagesContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  open = signal(false);
  messageText = '';
  uploading = signal(false);
  pendingFile = signal<File | null>(null);
  copiedMessageId = signal<string | null>(null);
  private copyTimeout: ReturnType<typeof setTimeout> | null = null;
  private shouldScroll = false;
  private initialized = false;

  get messages() { return this.chatService.messages; }
  get unreadCount() { return this.chatService.unreadCount; }
  get connected() { return this.chatService.connected; }
  get typingIndicator() { return this.chatService.typingIndicator; }
  get currentRoomId() { return this.chatService.currentRoomId; }

  isImageFile = isImageFile;
  formatFileSize = formatFileSize;

  ngOnInit(): void {
    this.chatService.connect();
  }

  ngOnDestroy(): void {
    this.chatService.disconnect();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll && this.messagesContainer) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  toggleChat(): void {
    this.open.update(v => !v);
    if (this.open()) {
      const roomId = this.currentRoomId();
      if (roomId && !this.initialized) {
        this.loadHistory(roomId);
        this.initialized = true;
      }
      if (roomId) {
        this.chatService.markRead(roomId);
      }
      this.shouldScroll = true;
    }
  }

  private loadHistory(roomId: string): void {
    this.chatService.getMessages(roomId).subscribe({
      next: (msgs) => {
        this.chatService.messages.set(msgs);
        this.shouldScroll = true;
      },
    });
  }

  sendMessage(): void {
    const roomId = this.currentRoomId();
    if (!roomId) return;

    const file = this.pendingFile();
    const text = this.messageText.trim();

    if (file) {
      this.uploading.set(true);
      this.chatService.uploadFile(roomId, file, text || undefined).subscribe({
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

    this.chatService.sendMessage(roomId, text);
    this.messageText = '';
    this.shouldScroll = true;
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
    const roomId = this.currentRoomId();
    if (roomId) {
      this.chatService.sendTyping(roomId);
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

  private scrollToBottom(): void {
    try {
      const el = this.messagesContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
    } catch { /* noop */ }
  }
}
