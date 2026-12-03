import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UtilisasiService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.peminjaman.findMany({
      include: {
        aset: {
          include: {
            kategori: true,
            ruangan: true,
          },
        },
      },
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    return this.prisma.peminjaman.findUnique({
      where: { id },
      include: { aset: true },
    });
  }

  async create(data: {
    noTransaksi?: string;
    peminjam: string;
    jabatanUnit?: string;
    asetId: number;
    waktuPinjam?: string | Date;
    waktuKembali?: string | Date;
    tujuan: string;
    status?: string;
  }) {
    const noTransaksi = data.noTransaksi || `TRX-${Date.now().toString().slice(-6)}`;
    return this.prisma.peminjaman.create({
      data: {
        noTransaksi,
        peminjam: data.peminjam,
        jabatanUnit: data.jabatanUnit || null,
        asetId: Number(data.asetId),
        waktuPinjam: data.waktuPinjam ? new Date(data.waktuPinjam) : new Date(),
        waktuKembali: data.waktuKembali ? new Date(data.waktuKembali) : null,
        tujuan: data.tujuan,
        status: data.status || 'Dipinjam',
      },
      include: { aset: true },
    });
  }

  async kembalikan(id: number, data: { kondisiKembali?: string; catatan?: string }) {
    return this.prisma.peminjaman.update({
      where: { id },
      data: {
        status: 'Selesai',
        waktuKembali: new Date(),
        kondisiKembali: data.kondisiKembali || 'Baik',
        catatan: data.catatan,
      },
      include: { aset: true },
    });
  }

  async update(id: number, data: any) {
    return this.prisma.peminjaman.update({
      where: { id },
      data: {
        ...data,
        asetId: data.asetId ? Number(data.asetId) : undefined,
        waktuPinjam: data.waktuPinjam ? new Date(data.waktuPinjam) : undefined,
        waktuKembali: data.waktuKembali ? new Date(data.waktuKembali) : undefined,
      },
    });
  }

  async delete(id: number) {
    return this.prisma.peminjaman.delete({ where: { id } });
  }
}
