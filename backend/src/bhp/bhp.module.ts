import { Module } from '@nestjs/common';
import { BhpController } from './bhp.controller';
import { BhpService } from './bhp.service';

@Module({
  controllers: [BhpController],
  providers: [BhpService],
  exports: [BhpService],
})
export class BhpModule {}
