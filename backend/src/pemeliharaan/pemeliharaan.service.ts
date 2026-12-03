import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PemeliharaanService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.pemeliharaan.findMany({
      include: {
        aset: {
          include: {
            ruangan: true,
            kategori: true,
          },
        },
      },
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    return this.prisma.pemeliharaan.findUnique({
      where: { id },
      include: { aset: true },
    });
  }

  async create(data: {
    kodeTiket?: string;
    asetId: number;
    pelapor: string;
    deskripsi: string;
    biaya?: number;
    status?: string;
    catatanTeknisi?: string;
    fotoKerusakan?: string;
    fotoPerbaikan?: string;
    kondisiAset?: string;
  }) {
    const kodeTiket = data.kodeTiket || `TKT-${Date.now().toString().slice(-6)}`;
    const result = await this.prisma.pemeliharaan.create({
      data: {
        kodeTiket,
        asetId: Number(data.asetId),
        pelapor: data.pelapor,
        deskripsi: data.deskripsi,
        biaya: data.biaya !== undefined ? Number(data.biaya) : null,
        status: data.status || 'Open',
        catatanTeknisi: data.catatanTeknisi,
        fotoKerusakan: data.fotoKerusakan || null,
        fotoPerbaikan: data.fotoPerbaikan || null,
      },
      include: { aset: true },
    });

    // ✅ Saat tiket kerusakan dibuat, otomatis update kondisi aset sesuai
    //    kondisi yang dilaporkan (default Rusak Ringan jika tidak diisi)
    if (data.asetId && data.kondisiAset) {
      await this.prisma.aset.update({
        where: { id: Number(data.asetId) },
        data: { kondisi: data.kondisiAset },
      });
    } else if (data.asetId && (!data.status || data.status === 'Open')) {
      // Jika baru lapor dan belum ada info kondisi, tandai sebagai Rusak Ringan
      await this.prisma.aset.update({
        where: { id: Number(data.asetId) },
        data: { kondisi: 'Rusak Ringan' },
      });
    }

    return result;
  }

  async update(id: number, data: any) {
    // Ambil data tiket saat ini untuk tahu asetId yang terkait
    const existing = await this.prisma.pemeliharaan.findUnique({
      where: { id },
      select: { asetId: true, status: true },
    });

    const updated = await this.prisma.pemeliharaan.update({
      where: { id },
      data: {
        ...data,
        asetId: data.asetId ? Number(data.asetId) : undefined,
        biaya: data.biaya !== undefined ? Number(data.biaya) : undefined,
        fotoKerusakan: data.fotoKerusakan !== undefined ? data.fotoKerusakan : undefined,
        fotoPerbaikan: data.fotoPerbaikan !== undefined ? data.fotoPerbaikan : undefined,
      },
      include: { aset: true },
    });

    // ✅ SINKRONISASI OTOMATIS: jika status tiket berubah ke "Selesai",
    //    update kondisi aset terkait menjadi "Baik"
    const targetAsetId = data.asetId ? Number(data.asetId) : existing?.asetId;
    if (data.status === 'Selesai' && targetAsetId) {
      await this.prisma.aset.update({
        where: { id: targetAsetId },
        data: { kondisi: 'Baik' },
      });
    }

    // ✅ SINKRONISASI OTOMATIS: jika tiket dibuka kembali (Open/Proses) dan
    //    ada data kondisi baru dikirim, update kondisi aset
    if (
      (data.status === 'Open' || data.status === 'Proses') &&
      data.kondisiAset &&
      targetAsetId
    ) {
      await this.prisma.aset.update({
        where: { id: targetAsetId },
        data: { kondisi: data.kondisiAset },
      });
    }

    return updated;
  }

  async delete(id: number) {
    return this.prisma.pemeliharaan.delete({ where: { id } });
  }
}
