import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AsetTetapService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.aset.findMany({
      include: {
        kategori: true,
        ruangan: {
          include: {
            penanggungJawab: true,
            gedung: true,
          },
        },
      },
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    const aset = await this.prisma.aset.findUnique({
      where: { id },
      include: {
        kategori: true,
        ruangan: {
          include: {
            penanggungJawab: true,
            gedung: true,
          },
        },
      },
    });
    if (!aset) throw new NotFoundException('Aset tidak ditemukan');
    return aset;
  }

  async findByKode(kode: string) {
    const aset = await this.prisma.aset.findFirst({
      where: {
        OR: [
          { kode: kode },
          { qrCode: kode },
          { kode: kode.replace(/^QR-/, '') },
        ],
      },
      include: {
        kategori: true,
        ruangan: true,
      },
    });
    if (!aset) throw new NotFoundException(`Aset dengan kode atau QR "${kode}" tidak ditemukan`);
    return aset;
  }

  async create(data: any) {
    const kode = data.kode || data.kodeBarang;
    const nama = data.nama || data.namaAset;

    if (!kode) throw new BadRequestException('Kode aset wajib diisi');
    if (!nama) throw new BadRequestException('Nama aset wajib diisi');

    try {
      const qrCodeString = `QR-${kode}`;
      return await this.prisma.aset.create({
        data: {
          kode,
          nama,
          kategoriId: Number(data.kategoriId),
          ruanganId: Number(data.ruanganId),
          tglPengadaan: data.tglPengadaan ? new Date(data.tglPengadaan) : new Date(),
          harga: Number(data.harga || 0),
          kondisi: data.kondisi || 'Baik',
          foto: data.foto || null,
          qrCode: qrCodeString,
        },
        include: {
          kategori: true,
          ruangan: true,
        },
      });
    } catch (e: any) {
      if (e.code === 'P2002') throw new BadRequestException('Aset dengan kode tersebut sudah ada');
      throw e;
    }
  }

  async update(id: number, data: any) {
    const kode = data.kode || data.kodeBarang;
    const nama = data.nama || data.namaAset;

    try {
      return await this.prisma.aset.update({
        where: { id },
        data: {
          kode: kode || undefined,
          nama: nama || undefined,
          kategoriId: data.kategoriId ? Number(data.kategoriId) : undefined,
          ruanganId: data.ruanganId ? Number(data.ruanganId) : undefined,
          tglPengadaan: data.tglPengadaan ? new Date(data.tglPengadaan) : undefined,
          harga: data.harga !== undefined ? Number(data.harga) : undefined,
          kondisi: data.kondisi || undefined,
          foto: data.foto !== undefined ? data.foto : undefined,
        },
        include: {
          kategori: true,
          ruangan: true,
        },
      });
    } catch (e: any) {
      if (e.code === 'P2002') throw new BadRequestException('Aset dengan kode tersebut sudah ada');
      throw e;
    }
  }

  async delete(id: number) {
    try {
      return await this.prisma.aset.delete({
        where: { id },
      });
    } catch (e: any) {
      if (e.code === 'P2003') throw new BadRequestException('Aset tidak dapat dihapus karena memiliki riwayat peminjaman atau pemeliharaan');
      throw e;
    }
  }
}
