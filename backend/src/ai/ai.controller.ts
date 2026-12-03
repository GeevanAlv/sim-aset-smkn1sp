import {
  Controller,
  Post,
  Body,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AiService } from './ai.service';

const imageFileFilter = (_req: any, file: any, cb: any) => {
  if (!file.mimetype.match(/\/(jpg|jpeg|png|webp|pdf)$/)) {
    cb(
      new BadRequestException(
        'Format file harus berupa gambar (jpg, jpeg, png, webp)',
      ),
      false,
    );
  } else {
    cb(null, true);
  }
};

@Controller('api/ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  /**
   * Set API Key runtime
   * POST /api/ai/set-api-key
   */
  @Post('set-api-key')
  setApiKey(@Body('apiKey') apiKey: string) {
    this.aiService.setApiKey(apiKey);
    return {
      success: true,
      message: apiKey ? 'API Key berhasil disimpan di sistem!' : 'API Key dihapus, sistem beralih ke Smart Local Engine.',
    };
  }

  /**
   * 1. Smart OCR Scan Nota Belanja
   * POST /api/ai/scan-nota
   */
  @Post('scan-nota')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      fileFilter: imageFileFilter,
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async scanNota(
    @UploadedFile() file: Express.Multer.File,
    @Body('apiKey') apiKey?: string,
  ) {
    if (!file) {
      return this.aiService.scanNota(Buffer.from(''), 'image/jpeg', apiKey);
    }
    return this.aiService.scanNota(file.buffer, file.mimetype, apiKey);
  }

  /**
   * 2. AI Vision Diagnosis Kerusakan Aset Fisik
   * POST /api/ai/diagnosa-kerusakan
   */
  @Post('diagnosa-kerusakan')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      fileFilter: imageFileFilter,
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async diagnosaKerusakan(
    @UploadedFile() file: Express.Multer.File,
    @Body('namaAset') namaAset?: string,
    @Body('deskripsiAwal') deskripsiAwal?: string,
    @Body('apiKey') apiKey?: string,
  ) {
    if (!file) {
      return this.aiService.diagnosaKerusakan(
        Buffer.from(''),
        'image/jpeg',
        namaAset,
        deskripsiAwal,
        apiKey,
      );
    }
    return this.aiService.diagnosaKerusakan(
      file.buffer,
      file.mimetype,
      namaAset,
      deskripsiAwal,
      apiKey,
    );
  }

  /**
   * 3. Sarpras AI Copilot / Asisten Chatbot
   * POST /api/ai/copilot-chat
   */
  @Post('copilot-chat')
  async copilotChat(
    @Body('message') message: string,
    @Body('history') history?: Array<{ role: string; content: string }>,
    @Body('apiKey') apiKey?: string,
  ) {
    if (!message || message.trim() === '') {
      throw new BadRequestException('Pesan pertanyaan tidak boleh kosong.');
    }
    return this.aiService.copilotChat(message, history || [], apiKey);
  }
}
