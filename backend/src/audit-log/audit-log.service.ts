import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateActivityLogDto {
  userId?: number | null;
  username: string;
  namaUser: string;
  role: string;
  aksi: string;
  modul: string;
  detail: string;
}

@Injectable()
export class AuditLogService {
  constructor(private prisma: PrismaService) {}

  async createLog(data: CreateActivityLogDto) {
    try {
      return await this.prisma.activityLog.create({
        data: {
          userId: data.userId ?? null,
          username: data.username || 'system',
          namaUser: data.namaUser || 'Sistem',
          role: data.role || 'SYSTEM',
          aksi: data.aksi,
          modul: data.modul,
          detail: data.detail,
        },
      });
    } catch {
      // Never break main request flow if audit logging fails
      return null;
    }
  }

  async findAll(params?: { modul?: string; aksi?: string; search?: string; limit?: number }) {
    const where: any = {};
    if (params?.modul) {
      where.modul = params.modul;
    }
    if (params?.aksi) {
      where.aksi = params.aksi;
    }
    if (params?.search) {
      where.OR = [
        { username: { contains: params.search } },
        { namaUser: { contains: params.search } },
        { detail: { contains: params.search } },
      ];
    }

    return this.prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: params?.limit ? Number(params.limit) : 200,
    });
  }
}
