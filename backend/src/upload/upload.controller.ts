import {
  Controller,
  Post,
  Put,
  UseInterceptors,
  UploadedFile,
  Param,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { PrismaService } from '../prisma/prisma.service';

// Multer storage configuration
const storage = diskStorage({
  destination: './uploads',
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = extname(file.originalname);
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const imageFileFilter = (_req: any, file: any, cb: any) => {
  if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|webp)$/)) {
    cb(new BadRequestException('Hanya file gambar yang diizinkan (jpg, jpeg, png, gif, webp)'), false);
  } else {
    cb(null, true);
  }
};

@Controller('api/upload')
export class UploadController {
  constructor(private prisma: PrismaService) {}

  /**
   * Upload foto aset
   * POST /api/upload/aset/:id/foto
   */
  @Put('aset/:id/foto')
  @UseInterceptors(
    FileInterceptor('file', {
      storage,
      fileFilter: imageFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 }, // Max 5MB
    }),
  )
  async uploadAsetFoto(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('File foto wajib dikirim');
    }

    const fotoPath = `/uploads/${file.filename}`;

    const aset = await this.prisma.aset.update({
      where: { id },
      data: { foto: fotoPath },
      include: { kategori: true, ruangan: true },
    });

    return { message: 'Foto aset berhasil diupload', foto: fotoPath, aset };
  }

  /**
   * Upload foto kerusakan pemeliharaan
   * PUT /api/upload/pemeliharaan/:id/foto-kerusakan
   */
  @Put('pemeliharaan/:id/foto-kerusakan')
  @UseInterceptors(
    FileInterceptor('file', {
      storage,
      fileFilter: imageFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadFotoKerusakan(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('File foto wajib dikirim');
    }

    const fotoPath = `/uploads/${file.filename}`;

    const pemeliharaan = await this.prisma.pemeliharaan.update({
      where: { id },
      data: { fotoKerusakan: fotoPath },
      include: { aset: true },
    });

    return { message: 'Foto kerusakan berhasil diupload', foto: fotoPath, pemeliharaan };
  }

  /**
   * Upload foto perbaikan pemeliharaan
   * PUT /api/upload/pemeliharaan/:id/foto-perbaikan
   */
  @Put('pemeliharaan/:id/foto-perbaikan')
  @UseInterceptors(
    FileInterceptor('file', {
      storage,
      fileFilter: imageFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadFotoPerbaikan(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('File foto wajib dikirim');
    }

    const fotoPath = `/uploads/${file.filename}`;

    const pemeliharaan = await this.prisma.pemeliharaan.update({
      where: { id },
      data: { fotoPerbaikan: fotoPath },
      include: { aset: true },
    });

    return { message: 'Foto perbaikan berhasil diupload', foto: fotoPath, pemeliharaan };
  }

  /**
   * Upload foto generik (tanpa update record)
   * POST /api/upload/foto
   */
  @Post('foto')
  @UseInterceptors(
    FileInterceptor('file', {
      storage,
      fileFilter: imageFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadFoto(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('File foto wajib dikirim');
    }

    const fotoPath = `/uploads/${file.filename}`;
    return { message: 'Foto berhasil diupload', foto: fotoPath };
  }
}
