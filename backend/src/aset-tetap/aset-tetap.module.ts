import { Module } from '@nestjs/common';
import { AsetTetapController } from './aset-tetap.controller';
import { AsetTetapService } from './aset-tetap.service';

@Module({
  controllers: [AsetTetapController],
  providers: [AsetTetapService]
})
export class AsetTetapModule {}
