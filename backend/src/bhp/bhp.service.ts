import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BhpService {
  constructor(private prisma: PrismaService) {}

  // --- BHP LIST ---
  async findAll() {
    return this.prisma.bhp.findMany({
      include: {
        satuan: true,
      },
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    return this.prisma.bhp.findUnique({
      where: { id },
      include: { satuan: true, transaksi: true },
    });
  }

  private normalizeName(name: string): string {
    return (name || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async create(data: { kode: string; nama: string; satuanId: number; stok?: number; stokMinimal?: number }) {
    const incomingStok = Number(data.stok || 0);
    const normTarget = this.normalizeName(data.nama);

    // Check if an item with the same normalized name already exists
    if (normTarget) {
      const existingAll = await this.prisma.bhp.findMany({ include: { satuan: true } });
      const existing = existingAll.find((b) => this.normalizeName(b.nama) === normTarget);

      if (existing) {
        if (incomingStok > 0) {
          const [updated] = await this.prisma.$transaction([
            this.prisma.bhp.update({
              where: { id: existing.id },
              data: { stok: existing.stok + incomingStok },
              include: { satuan: true },
            }),
            this.prisma.transaksiBhp.create({
              data: {
                bhpId: existing.id,
                jenis: 'Masuk',
                qty: incomingStok,
                unitPeminta: 'Penambahan Stok Otomatis',
                keterangan: `Digabungkan otomatis ke barang yang sudah ada (${existing.kode})`,
              },
            }),
          ]);
          return updated;
        }
        return existing;
      }
    }

    return this.prisma.bhp.create({
      data: {
        kode: data.kode,
        nama: data.nama,
        satuanId: Number(data.satuanId),
        stok: incomingStok,
        stokMinimal: Number(data.stokMinimal || 5),
      },
      include: { satuan: true },
    });
  }

  async update(id: number, data: any) {
    return this.prisma.bhp.update({
      where: { id },
      data: {
        ...data,
        satuanId: data.satuanId ? Number(data.satuanId) : undefined,
        stok: data.stok !== undefined ? Number(data.stok) : undefined,
        stokMinimal: data.stokMinimal !== undefined ? Number(data.stokMinimal) : undefined,
      },
      include: { satuan: true },
    });
  }

  async delete(id: number) {
    const bhpId = Number(id);
    const [, deleted] = await this.prisma.$transaction([
      this.prisma.transaksiBhp.deleteMany({ where: { bhpId } }),
      this.prisma.bhp.delete({ where: { id: bhpId } }),
    ]);
    return deleted;
  }

  // --- TRANSAKSI BHP ---
  async findAllTransaksi() {
    return this.prisma.transaksiBhp.findMany({
      include: {
        bhp: {
          include: { satuan: true },
        },
      },
      orderBy: { id: 'desc' },
    });
  }

  async createTransaksi(data: {
    bhpId: number;
    jenis: string; // 'Masuk' | 'Keluar'
    qty: number;
    unitPeminta?: string;
    keterangan?: string;
  }) {
    const bhp = await this.prisma.bhp.findUnique({ where: { id: Number(data.bhpId) } });
    if (!bhp) throw new BadRequestException('BHP tidak ditemukan');

    const qty = Number(data.qty || 1);
    if (data.jenis === 'Keluar' && bhp.stok < qty) {
      throw new BadRequestException(`Stok tidak mencukupi! Stok saat ini: ${bhp.stok}`);
    }

    const newStok = data.jenis === 'Masuk' ? bhp.stok + qty : bhp.stok - qty;

    // Run transaction
    const [transaksi] = await this.prisma.$transaction([
      this.prisma.transaksiBhp.create({
        data: {
          bhpId: Number(data.bhpId),
          jenis: data.jenis,
          qty,
          unitPeminta: data.unitPeminta,
          keterangan: data.keterangan,
        },
        include: { bhp: true },
      }),
      this.prisma.bhp.update({
        where: { id: Number(data.bhpId) },
        data: { stok: newStok },
      }),
    ]);

    return transaksi;
  }
}
