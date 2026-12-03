import { Module } from '@nestjs/common';
import { PengadaanController } from './pengadaan.controller';
import { PengadaanService } from './pengadaan.service';

@Module({
  controllers: [PengadaanController],
  providers: [PengadaanService],
  exports: [PengadaanService],
})
export class PengadaanModule {}
