import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { Roles } from '../auth/roles.decorator';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

@Controller('users')
export class UsersController {
  constructor(private users: UsersService) {}

  // ADMIN only - vrne vse userje (brez gesel)
  @Get()
  @Roles('ADMIN')
  findAll() {
    return this.users.findAll();
  }

  @Get('me')
  me(@Req() req: any) {
    return this.users.me(req.user.userId);
  }

  @Post('me/avatar')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/avatars',
        filename: (req, file, cb) => {
          const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          cb(null, unique + extname(file.originalname).toLowerCase());
        },
      }),
      limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
      fileFilter: (req, file, cb) => {
        const ext = extname(file.originalname).toLowerCase();
        const ok =
          ALLOWED_MIME_TYPES.includes(file.mimetype) &&
          ALLOWED_EXTENSIONS.includes(ext);
        cb(
          ok ? null : new BadRequestException('Only JPG/PNG/WEBP allowed'),
          ok,
        );
      },
    }),
  )
  async uploadAvatar(
    @Req() req: any,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('File is required');

    const avatarUrl = `/uploads/avatars/${file.filename}`;
    return this.users.setAvatar(req.user.userId, avatarUrl);
  }
}
