import { Module } from '@nestjs/common';
import { GedungRuanganController } from './gedung-ruangan.controller';
import { GedungRuanganService } from './gedung-ruangan.service';

@Module({
  controllers: [GedungRuanganController],
  providers: [GedungRuanganService],
  exports: [GedungRuanganService],
})
export class GedungRuanganModule {}
