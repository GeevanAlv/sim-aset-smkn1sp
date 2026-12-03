import { Module } from '@nestjs/common';
import { PemeliharaanController } from './pemeliharaan.controller';
import { PemeliharaanService } from './pemeliharaan.service';

@Module({
  controllers: [PemeliharaanController],
  providers: [PemeliharaanService],
  exports: [PemeliharaanService],
})
export class PemeliharaanModule {}
