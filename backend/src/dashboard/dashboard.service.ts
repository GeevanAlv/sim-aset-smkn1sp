import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats() {
    const [
      totalAset,
      asets,
      bhps,
      pemeliharaanAktif,
      peminjamanAktif,
      recentPeminjaman,
      recentPemeliharaan,
    ] = await Promise.all([
      this.prisma.aset.count(),
      this.prisma.aset.findMany({
        select: {
          harga: true,
          kondisi: true,
          kategori: { select: { nama: true } },
          ruangan: { select: { nama: true } },
        },
      }),
      this.prisma.bhp.findMany({ select: { stok: true, stokMinimal: true } }),
      this.prisma.pemeliharaan.count({ where: { status: { in: ['Open', 'Proses'] } } }),
      this.prisma.peminjaman.count({ where: { status: 'Dipinjam' } }),
      this.prisma.peminjaman.findMany({
        take: 5,
        orderBy: { id: 'desc' },
        include: { aset: true },
      }),
      this.prisma.pemeliharaan.findMany({
        take: 5,
        orderBy: { id: 'desc' },
        include: { aset: true },
      }),
    ]);

    const totalNilaiAset = asets.reduce((sum, item) => sum + (item.harga || 0), 0);
    const bhpLowStock = bhps.filter((item) => item.stok <= item.stokMinimal).length;

    const kondisi = {
      baik: asets.filter((item) => item.kondisi === 'Baik').length,
      rusakRingan: asets.filter((item) => item.kondisi === 'Rusak Ringan').length,
      rusakBerat: asets.filter((item) => item.kondisi === 'Rusak Berat').length,
    };

    // Grouping by kategori
    const kategoriMap: Record<string, { count: number; totalNilai: number }> = {};
    for (const a of asets) {
      const kat = a.kategori?.nama || 'Lainnya';
      if (!kategoriMap[kat]) kategoriMap[kat] = { count: 0, totalNilai: 0 };
      kategoriMap[kat].count += 1;
      kategoriMap[kat].totalNilai += a.harga || 0;
    }
    const chartKategori = Object.keys(kategoriMap).map((name) => ({
      name,
      count: kategoriMap[name].count,
      totalNilai: kategoriMap[name].totalNilai,
    }));

    // Grouping by ruangan
    const ruanganMap: Record<string, number> = {};
    for (const a of asets) {
      const rua = a.ruangan?.nama || 'Tanpa Ruangan';
      ruanganMap[rua] = (ruanganMap[rua] || 0) + 1;
    }
    const chartRuangan = Object.keys(ruanganMap).map((name) => ({
      name,
      count: ruanganMap[name],
    })).sort((a, b) => b.count - a.count).slice(0, 7);

    // Combine recent activities
    const recentActivity = [
      ...recentPeminjaman.map((p) => ({
        id: `p-${p.id}`,
        tanggal: p.waktuPinjam,
        kodeAset: p.aset?.kode || '-',
        namaAset: p.aset?.nama || '-',
        jenis: 'Peminjaman',
        status: p.status,
        petugas: p.peminjam,
      })),
      ...recentPemeliharaan.map((m) => ({
        id: `m-${m.id}`,
        tanggal: m.createdAt,
        kodeAset: m.aset?.kode || '-',
        namaAset: m.aset?.nama || '-',
        jenis: 'Pemeliharaan',
        status: m.status,
        petugas: m.pelapor,
      })),
    ].sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime()).slice(0, 5);

    return {
      stats: {
        totalNilaiAset,
        totalUnit: totalAset,
        bhpLowStock,
        asetPerbaikan: pemeliharaanAktif,
        peminjamanAktif,
      },
      kondisi,
      recentActivity,
      chartKategori,
      chartRuangan,
    };
  }
}
