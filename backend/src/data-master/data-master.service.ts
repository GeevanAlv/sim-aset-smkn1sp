import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DataMasterService {
  constructor(private prisma: PrismaService) {}

  // --- KATEGORI ---
  async findAllKategori() {
    return this.prisma.kategori.findMany({ orderBy: { id: 'desc' } });
  }

  async createKategori(data: { nama: string; deskripsi?: string; masaManfaatBulan?: number }) {
    try {
      return await this.prisma.kategori.create({
        data: {
          nama: data.nama,
          deskripsi: data.deskripsi,
          masaManfaatBulan:
            data.masaManfaatBulan !== undefined ? Number(data.masaManfaatBulan) : 48,
        },
      });
    } catch (e: any) {
      if (e.code === 'P2002') throw new BadRequestException('Kategori dengan nama tersebut sudah ada');
      throw e;
    }
  }

  async updateKategori(
    id: number,
    data: { nama?: string; deskripsi?: string; masaManfaatBulan?: number },
  ) {
    try {
      const updateData: any = {};
      if (data.nama !== undefined) updateData.nama = data.nama;
      if (data.deskripsi !== undefined) updateData.deskripsi = data.deskripsi;
      if (data.masaManfaatBulan !== undefined) {
        updateData.masaManfaatBulan = Number(data.masaManfaatBulan);
      }
      return await this.prisma.kategori.update({ where: { id }, data: updateData });
    } catch (e: any) {
      if (e.code === 'P2002') throw new BadRequestException('Kategori dengan nama tersebut sudah ada');
      throw e;
    }
  }

  async deleteKategori(id: number) {
    try {
      return await this.prisma.kategori.delete({ where: { id } });
    } catch (e: any) {
      if (e.code === 'P2003') throw new BadRequestException('Kategori tidak dapat dihapus karena masih digunakan oleh data aset');
      throw e;
    }
  }

  // --- SATUAN ---
  async findAllSatuan() {
    return this.prisma.satuan.findMany({ orderBy: { id: 'desc' } });
  }

  async createSatuan(data: { nama: string }) {
    try {
      return await this.prisma.satuan.create({ data });
    } catch (e: any) {
      if (e.code === 'P2002') throw new BadRequestException('Satuan dengan nama tersebut sudah ada');
      throw e;
    }
  }

  async updateSatuan(id: number, data: { nama?: string }) {
    try {
      return await this.prisma.satuan.update({ where: { id }, data });
    } catch (e: any) {
      if (e.code === 'P2002') throw new BadRequestException('Satuan dengan nama tersebut sudah ada');
      throw e;
    }
  }

  async deleteSatuan(id: number) {
    try {
      return await this.prisma.satuan.delete({ where: { id } });
    } catch (e: any) {
      if (e.code === 'P2003') throw new BadRequestException('Satuan tidak dapat dihapus karena masih digunakan oleh data BHP');
      throw e;
    }
  }

  // --- PENANGGUNG JAWAB ---
  async findAllPenanggungJawab() {
    return this.prisma.penanggungJawab.findMany({ orderBy: { id: 'desc' } });
  }

  async createPenanggungJawab(data: { nip: string; nama: string; jabatan: string }) {
    try {
      return await this.prisma.penanggungJawab.create({ data });
    } catch (e: any) {
      if (e.code === 'P2002') throw new BadRequestException('Penanggung Jawab dengan NIP tersebut sudah terdaftar');
      throw e;
    }
  }

  async updatePenanggungJawab(id: number, data: { nip?: string; nama?: string; jabatan?: string }) {
    try {
      return await this.prisma.penanggungJawab.update({ where: { id }, data });
    } catch (e: any) {
      if (e.code === 'P2002') throw new BadRequestException('Penanggung Jawab dengan NIP tersebut sudah terdaftar');
      throw e;
    }
  }

  async deletePenanggungJawab(id: number) {
    try {
      return await this.prisma.penanggungJawab.delete({ where: { id } });
    } catch (e: any) {
      if (e.code === 'P2003') throw new BadRequestException('Penanggung Jawab tidak dapat dihapus karena masih terhubung dengan ruangan');
      throw e;
    }
  }
}
