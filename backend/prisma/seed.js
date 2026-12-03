"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('Seeding initial data for SMKN 1 Simpang Pematang...');
    const katElektronik = await prisma.kategori.upsert({
        where: { nama: 'Elektronik & IT' },
        update: {},
        create: { nama: 'Elektronik & IT', deskripsi: 'Peralatan komputer, laptop, proyektor, dan jaringan' },
    });
    const katMebel = await prisma.kategori.upsert({
        where: { nama: 'Furnitur & Mebel' },
        update: {},
        create: { nama: 'Furnitur & Mebel', deskripsi: 'Meja, kursi siswa, lemari arsip, papan tulis' },
    });
    const katMesin = await prisma.kategori.upsert({
        where: { nama: 'Mesin & Alat Praktik' },
        update: {},
        create: { nama: 'Mesin & Alat Praktik', deskripsi: 'Mesin bubut, alat ukur otomotif, perlengkapan bengkel' },
    });
    const katKendaraan = await prisma.kategori.upsert({
        where: { nama: 'Kendaraan Dinas' },
        update: {},
        create: { nama: 'Kendaraan Dinas', deskripsi: 'Kendaraan operasional sekolah' },
    });
    const satUnit = await prisma.satuan.upsert({
        where: { nama: 'Unit' },
        update: {},
        create: { nama: 'Unit' },
    });
    const satRim = await prisma.satuan.upsert({
        where: { nama: 'Rim' },
        update: {},
        create: { nama: 'Rim' },
    });
    const satKotak = await prisma.satuan.upsert({
        where: { nama: 'Kotak' },
        update: {},
        create: { nama: 'Kotak' },
    });
    const satPcs = await prisma.satuan.upsert({
        where: { nama: 'Pcs' },
        update: {},
        create: { nama: 'Pcs' },
    });
    const pj1 = await prisma.penanggungJawab.upsert({
        where: { nip: '198503152010011002' },
        update: {},
        create: {
            nip: '198503152010011002',
            nama: 'Budi Santoso, S.Kom',
            jabatan: 'Kepala Lab Komputer',
        },
    });
    const pj2 = await prisma.penanggungJawab.upsert({
        where: { nip: '197908122005021003' },
        update: {},
        create: {
            nip: '197908122005021003',
            nama: 'Ir. Ahmad Zulkarnain, M.T',
            jabatan: 'Kepala Bengkel Otomotif',
        },
    });
    const pj3 = await prisma.penanggungJawab.upsert({
        where: { nip: '198211052008012015' },
        update: {},
        create: {
            nip: '198211052008012015',
            nama: 'Siti Rahmawati, S.Pd',
            jabatan: 'Wakil Kepala Sarpras',
        },
    });
    const gdA = await prisma.gedung.upsert({
        where: { kode: 'GD-A' },
        update: {},
        create: {
            kode: 'GD-A',
            nama: 'Gedung Utama & Administrasi',
            jumlahLantai: 2,
            luas: 650.0,
        },
    });
    const gdB = await prisma.gedung.upsert({
        where: { kode: 'GD-B' },
        update: {},
        create: {
            kode: 'GD-B',
            nama: 'Gedung Laboratorium & Praktik',
            jumlahLantai: 2,
            luas: 820.0,
        },
    });
    const rLab1 = await prisma.ruangan.upsert({
        where: { kode: 'LAB-KOM-1' },
        update: {},
        create: {
            kode: 'LAB-KOM-1',
            nama: 'Laboratorium Komputer 1 (TKJ & RPL)',
            tipe: 'Lab',
            kapasitas: 36,
            gedungId: gdB.id,
            penanggungJawabId: pj1.id,
        },
    });
    const rBengkel = await prisma.ruangan.upsert({
        where: { kode: 'BKL-OTO-1' },
        update: {},
        create: {
            kode: 'BKL-OTO-1',
            nama: 'Bengkel Teknik Kendaraan Ringan',
            tipe: 'Lab',
            kapasitas: 40,
            gedungId: gdB.id,
            penanggungJawabId: pj2.id,
        },
    });
    const rSarpras = await prisma.ruangan.upsert({
        where: { kode: 'GDG-SARPRAS' },
        update: {},
        create: {
            kode: 'GDG-SARPRAS',
            nama: 'Ruang Sarana & Prasarana',
            tipe: 'Kantor',
            kapasitas: 10,
            gedungId: gdA.id,
            penanggungJawabId: pj3.id,
        },
    });
    const aset1 = await prisma.aset.upsert({
        where: { kode: 'AST-2026-001' },
        update: {},
        create: {
            kode: 'AST-2026-001',
            nama: 'PC All-in-One Asus Core i7 16GB RAM',
            kategoriId: katElektronik.id,
            ruanganId: rLab1.id,
            tglPengadaan: new Date('2026-01-15'),
            harga: 14500000,
            kondisi: 'Baik',
            qrCode: 'QR-AST-2026-001',
        },
    });
    const aset2 = await prisma.aset.upsert({
        where: { kode: 'AST-2026-002' },
        update: {},
        create: {
            kode: 'AST-2026-002',
            nama: 'Proyektor Epson EB-E500 3300 Lumens',
            kategoriId: katElektronik.id,
            ruanganId: rLab1.id,
            tglPengadaan: new Date('2026-02-10'),
            harga: 6200000,
            kondisi: 'Baik',
            qrCode: 'QR-AST-2026-002',
        },
    });
    const aset3 = await prisma.aset.upsert({
        where: { kode: 'AST-2026-003' },
        update: {},
        create: {
            kode: 'AST-2026-003',
            nama: 'Mesin Spooring 3D Hunter Otomotif',
            kategoriId: katMesin.id,
            ruanganId: rBengkel.id,
            tglPengadaan: new Date('2025-11-20'),
            harga: 85000000,
            kondisi: 'Baik',
            qrCode: 'QR-AST-2026-003',
        },
    });
    const aset4 = await prisma.aset.upsert({
        where: { kode: 'AST-2026-004' },
        update: {},
        create: {
            kode: 'AST-2026-004',
            nama: 'AC Daikin 2 PK Inverter',
            kategoriId: katElektronik.id,
            ruanganId: rSarpras.id,
            tglPengadaan: new Date('2025-08-14'),
            harga: 7800000,
            kondisi: 'Rusak Ringan',
            qrCode: 'QR-AST-2026-004',
        },
    });
    const bhp1 = await prisma.bhp.upsert({
        where: { kode: 'BHP-001' },
        update: {},
        create: {
            kode: 'BHP-001',
            nama: 'Kertas HVS A4 80gr PaperOne',
            satuanId: satRim.id,
            stok: 18,
            stokMinimal: 5,
        },
    });
    const bhp2 = await prisma.bhp.upsert({
        where: { kode: 'BHP-002' },
        update: {},
        create: {
            kode: 'BHP-002',
            nama: 'Tinta Printer Epson 003 Hitam',
            satuanId: satKotak.id,
            stok: 2,
            stokMinimal: 5,
        },
    });
    const bhp3 = await prisma.bhp.upsert({
        where: { kode: 'BHP-003' },
        update: {},
        create: {
            kode: 'BHP-003',
            nama: 'Konektor RJ45 Cat6 Belden (isi 50)',
            satuanId: satKotak.id,
            stok: 12,
            stokMinimal: 3,
        },
    });
    await prisma.pengadaan.upsert({
        where: { nomor: 'PGD/2026/02/001' },
        update: {},
        create: {
            nomor: 'PGD/2026/02/001',
            tanggal: new Date('2026-02-01'),
            namaBarang: 'Switch Cisco 24-Port Gigabit Managed',
            qty: 2,
            estimasiHarga: 12500000,
            unitPengaju: 'Jurusan Teknik Komputer & Jaringan',
            status: 'Disetujui',
        },
    });
    await prisma.pengadaan.upsert({
        where: { nomor: 'PGD/2026/03/004' },
        update: {},
        create: {
            nomor: 'PGD/2026/03/004',
            tanggal: new Date('2026-03-05'),
            namaBarang: 'Toolkit Mekanik Lengkap Set Tekiro',
            qty: 5,
            estimasiHarga: 15000000,
            unitPengaju: 'Jurusan Teknik Kendaraan Ringan',
            status: 'Pending',
        },
    });
    await prisma.peminjaman.upsert({
        where: { noTransaksi: 'TRX-PINJAM-001' },
        update: {},
        create: {
            noTransaksi: 'TRX-PINJAM-001',
            peminjam: 'Dewi Lestari, S.Pd',
            asetId: aset2.id,
            waktuPinjam: new Date('2026-10-10T08:00:00Z'),
            waktuKembali: new Date('2026-10-10T14:00:00Z'),
            tujuan: 'Presentasi Sosialisasi Uji Kompetensi Keahlian di Aula',
            status: 'Dipinjam',
        },
    });
    await prisma.pemeliharaan.upsert({
        where: { kodeTiket: 'TKT-2026-001' },
        update: {},
        create: {
            kodeTiket: 'TKT-2026-001',
            asetId: aset4.id,
            pelapor: 'Siti Rahmawati, S.Pd',
            deskripsi: 'AC tidak mengeluarkan udara dingin, indikator berkedip warna kuning',
            biaya: 350000,
            status: 'Proses',
            catatanTeknisi: 'Freon berkurang dan perlu pembersihan filter outdoor',
        },
    });
    console.log('Seeding finished successfully.');
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map