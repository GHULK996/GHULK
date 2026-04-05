import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Body,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User, UserRole } from '../users/entities/user.entity';
import { ChatService } from './chat.service';
import { ChatGateway } from './chat.gateway';

const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/csv',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const uploadStorage = diskStorage({
  destination: join(process.cwd(), 'apps/api/uploads/chat'),
  filename: (_req, file, cb) => {
    const uniqueName = `${uuidv4()}${extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly chatGateway: ChatGateway,
  ) {}

  @Get('my-room')
  async getMyRoom(@CurrentUser() user: User) {
    return this.chatService.getOrCreateRoom(user.id);
  }

  @Get('rooms')
  async getRooms(
    @CurrentUser() user: User,
    @Query('search') search?: string,
  ) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException();
    }
    return this.chatService.getRoomsForAdmin(search);
  }

  @Get('rooms/:roomId/messages')
  async getMessages(
    @CurrentUser() user: User,
    @Param('roomId') roomId: string,
    @Query('limit') limit?: string,
    @Query('before') before?: string,
  ) {
    // Verify access
    const room = await this.chatService.getRoomById(roomId);
    if (!room) throw new BadRequestException('Room not found');
    if (user.role !== UserRole.ADMIN && room.userId !== user.id) {
      throw new ForbiddenException();
    }

    return this.chatService.getMessages(
      roomId,
      limit ? parseInt(limit, 10) : 50,
      before,
    );
  }

  @Get('unread-count')
  async getUnreadCount(@CurrentUser() user: User) {
    if (user.role === UserRole.ADMIN) {
      const count = await this.chatService.getTotalUnreadForAdmin();
      return { count };
    }
    const count = await this.chatService.getUnreadCountForUser(user.id);
    return { count };
  }

  @Post('rooms/:roomId/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: uploadStorage,
      limits: { fileSize: MAX_FILE_SIZE },
      fileFilter: (_req, file, cb) => {
        if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('File type not allowed'), false);
        }
      },
    }),
  )
  async uploadFile(
    @CurrentUser() user: User,
    @Param('roomId') roomId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('content') content?: string,
  ) {
    // Verify access
    const room = await this.chatService.getRoomById(roomId);
    if (!room) throw new BadRequestException('Room not found');
    if (user.role !== UserRole.ADMIN && room.userId !== user.id) {
      throw new ForbiddenException();
    }

    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const senderRole = user.role === UserRole.ADMIN ? 'ADMIN' : 'USER';

    const message = await this.chatService.saveMessage(
      roomId,
      user.id,
      senderRole as 'USER' | 'ADMIN',
      content?.trim() || null,
      {
        fileName: file.originalname,
        fileUrl: `/uploads/chat/${file.filename}`,
        fileType: file.mimetype,
        fileSize: file.size,
      },
    );

    // Broadcast via WebSocket
    const updatedRoom = await this.chatService.getRoomById(roomId);
    await this.chatGateway.emitNewMessage(
      roomId,
      message,
      updatedRoom,
      senderRole as 'USER' | 'ADMIN',
    );

    return message;
  }
}
