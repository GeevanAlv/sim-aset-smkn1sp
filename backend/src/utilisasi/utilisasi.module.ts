import { Module } from '@nestjs/common';
import { UtilisasiController } from './utilisasi.controller';
import { UtilisasiService } from './utilisasi.service';

@Module({
  controllers: [UtilisasiController],
  providers: [UtilisasiService],
  exports: [UtilisasiService],
})
export class UtilisasiModule {}
