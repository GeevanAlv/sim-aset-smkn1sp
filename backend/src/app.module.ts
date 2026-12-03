import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UploadModule } from './upload/upload.module';
import { DataMasterModule } from './data-master/data-master.module';
import { GedungRuanganModule } from './gedung-ruangan/gedung-ruangan.module';
import { AsetTetapModule } from './aset-tetap/aset-tetap.module';
import { PengadaanModule } from './pengadaan/pengadaan.module';
import { BhpModule } from './bhp/bhp.module';
import { UtilisasiModule } from './utilisasi/utilisasi.module';
import { PemeliharaanModule } from './pemeliharaan/pemeliharaan.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AiModule } from './ai/ai.module';
import { AuditLogModule } from './audit-log/audit-log.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UploadModule,
    DataMasterModule,
    GedungRuanganModule,
    AsetTetapModule,
    PengadaanModule,
    BhpModule,
    UtilisasiModule,
    PemeliharaanModule,
    DashboardModule,
    AiModule,
    AuditLogModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
