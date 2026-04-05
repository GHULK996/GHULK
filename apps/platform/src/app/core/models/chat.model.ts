export interface ChatRoom {
  id: string;
  userId: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  lastMessageText: string | null;
  lastMessageAt: string | null;
  unreadByAdmin: number;
  unreadByUser: number;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string | null;
  senderRole: 'USER' | 'ADMIN';
  content: string | null;
  fileName: string | null;
  fileUrl: string | null;
  fileType: string | null;
  fileSize: number | null;
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
}

export function isImageFile(msg: ChatMessage): boolean {
  return !!msg.fileType && msg.fileType.startsWith('image/');
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
