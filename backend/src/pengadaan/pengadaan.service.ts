import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PengadaanService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.pengadaan.findMany({
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    return this.prisma.pengadaan.findUnique({ where: { id } });
  }

  async create(data: {
    nomor: string;
    tanggal?: string | Date;
    namaBarang: string;
    qty: number;
    estimasiHarga: number;
    unitPengaju: string;
    status?: string;
  }) {
    return this.prisma.pengadaan.create({
      data: {
        nomor: data.nomor,
        tanggal: data.tanggal ? new Date(data.tanggal) : new Date(),
        namaBarang: data.namaBarang,
        qty: Number(data.qty || 1),
        estimasiHarga: Number(data.estimasiHarga || 0),
        unitPengaju: data.unitPengaju,
        status: data.status || 'Pending',
      },
    });
  }

  async update(id: number, data: any) {
    return this.prisma.pengadaan.update({
      where: { id },
      data: {
        ...data,
        qty: data.qty !== undefined ? Number(data.qty) : undefined,
        estimasiHarga: data.estimasiHarga !== undefined ? Number(data.estimasiHarga) : undefined,
        tanggal: data.tanggal ? new Date(data.tanggal) : undefined,
      },
    });
  }

  async updateStatus(id: number, status: string) {
    return this.prisma.pengadaan.update({
      where: { id },
      data: { status },
    });
  }

  async terimaBarang(
    id: number,
    data: {
      qtyDiterima?: number;
      tanggalTerima?: string;
      tujuanStok?: 'ASET' | 'BHP' | 'NONE';
      kategoriId?: number;
      ruanganId?: number;
      satuanId?: number;
      kondisiBarang?: string;
    },
  ) {
    const pengadaan = await this.prisma.pengadaan.findUnique({ where: { id } });
    if (!pengadaan) throw new Error('Data pengadaan tidak ditemukan');

    const qty = Math.max(1, Number(data.qtyDiterima || pengadaan.qty || 1));
    const tglTerima = data.tanggalTerima ? new Date(data.tanggalTerima) : new Date();
    const kondisi = data.kondisiBarang === 'Tidak Sesuai' ? 'Rusak Ringan' : 'Baik';

    const updatedPengadaan = await this.prisma.pengadaan.update({
      where: { id },
      data: { status: 'Penerimaan' },
    });

    let syncedCount = 0;

    if (data.tujuanStok === 'ASET' && data.kategoriId && data.ruanganId) {
      const unitHarga = pengadaan.qty > 0 ? Math.round(pengadaan.estimasiHarga / pengadaan.qty) : pengadaan.estimasiHarga;
      const prefix = `AST-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;

      for (let i = 1; i <= qty; i++) {
        const kode = qty > 1 ? `${prefix}-${i}` : prefix;
        await this.prisma.aset.create({
          data: {
            kode,
            nama: pengadaan.namaBarang,
            kategoriId: Number(data.kategoriId),
            ruanganId: Number(data.ruanganId),
            tglPengadaan: tglTerima,
            harga: Number(unitHarga || 0),
            kondisi,
            qrCode: `QR-${kode}`,
          },
        });
        syncedCount++;
      }
    } else if (data.tujuanStok === 'BHP' && data.satuanId) {
      const normTarget = pengadaan.namaBarang
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const allBhp = await this.prisma.bhp.findMany();
      const existing = allBhp.find(
        (b) =>
          b.nama
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim() === normTarget,
      );

      if (existing) {
        await this.prisma.$transaction([
          this.prisma.bhp.update({
            where: { id: existing.id },
            data: { stok: existing.stok + qty },
          }),
          this.prisma.transaksiBhp.create({
            data: {
              bhpId: existing.id,
              jenis: 'Masuk',
              qty,
              unitPeminta: `Pengadaan ${pengadaan.nomor}`,
              keterangan: `Penerimaan pengadaan (${pengadaan.unitPengaju})`,
            },
          }),
        ]);
      } else {
        const kodeBhp = `BHP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
        const createdBhp = await this.prisma.bhp.create({
          data: {
            kode: kodeBhp,
            nama: pengadaan.namaBarang,
            satuanId: Number(data.satuanId),
            stok: qty,
            stokMinimal: 5,
          },
        });
        await this.prisma.transaksiBhp.create({
          data: {
            bhpId: createdBhp.id,
            jenis: 'Masuk',
            qty,
            unitPeminta: `Pengadaan ${pengadaan.nomor}`,
            keterangan: `Penerimaan pengadaan awal (${pengadaan.unitPengaju})`,
          },
        });
      }
      syncedCount = qty;
    }

    return {
      pengadaan: updatedPengadaan,
      syncedCount,
      tujuanStok: data.tujuanStok || 'NONE',
    };
  }

  async delete(id: number) {
    return this.prisma.pengadaan.delete({ where: { id } });
  }
}
