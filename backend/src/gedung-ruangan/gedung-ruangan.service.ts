import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GedungRuanganService {
  constructor(private prisma: PrismaService) {}

  // --- GEDUNG ---
  async findAllGedung() {
    return this.prisma.gedung.findMany({
      include: {
        ruangan: true,
      },
    });
  }

  async createGedung(data: { kode: string; nama: string; jumlahLantai: number; luas: number }) {
    return this.prisma.gedung.create({ data });
  }

  async updateGedung(id: number, data: { kode?: string; nama?: string; jumlahLantai?: number; luas?: number }) {
    return this.prisma.gedung.update({ where: { id }, data });
  }

  async deleteGedung(id: number) {
    return this.prisma.gedung.delete({ where: { id } });
  }

  // --- RUANGAN ---
  async findAllRuangan() {
    return this.prisma.ruangan.findMany({
      include: {
        gedung: true,
        penanggungJawab: true,
      },
    });
  }

  async createRuangan(data: {
    kode: string;
    nama: string;
    tipe: string;
    kapasitas: number;
    gedungId: number;
    penanggungJawabId?: number;
  }) {
    return this.prisma.ruangan.create({ data });
  }

  async updateRuangan(id: number, data: any) {
    return this.prisma.ruangan.update({ where: { id }, data });
  }

  async deleteRuangan(id: number) {
    return this.prisma.ruangan.delete({ where: { id } });
  }
}
