import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuditLogService } from './audit-log.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/audit-log')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get()
  findAll(
    @Query('modul') modul?: string,
    @Query('aksi') aksi?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ) {
    return this.auditLogService.findAll({
      modul,
      aksi,
      search,
      limit: limit ? Number(limit) : 200,
    });
  }
}
