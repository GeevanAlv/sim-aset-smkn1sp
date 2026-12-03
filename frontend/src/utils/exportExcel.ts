import * as XLSX from 'xlsx';
import dayjs from 'dayjs';

export interface AsetExportRow {
  kodeBarang: string;
  namaAset: string;
  kategoriNama: string;
  ruanganNama: string;
  tanggalPengadaan: string;
  harga: number;
  kondisi: string;
  sumberDana?: string;
  keterangan?: string;
}

export const exportAsetTetapToExcel = (
  data: AsetExportRow[],
  filterTitle: string = 'Seluruh Ruangan'
) => {
  const currentDate = dayjs().format('DD-MM-YYYY');
  const nowDisplay = dayjs().format('DD MMMM YYYY');

  // Format baris data
  const rows = data.map((item, index) => ({
    'No': index + 1,
    'Kode Barang': item.kodeBarang,
    'Nama Barang / Aset': item.namaAset,
    'Kategori': item.kategoriNama,
    'Ruangan / Penempatan': item.ruanganNama,
    'Tgl Pengadaan': item.tanggalPengadaan,
    'Kondisi': item.kondisi,
    'Sumber Dana': item.sumberDana || 'BOS / APBD',
    'Nilai Perolehan (Rp)': item.harga,
  }));

  // Hitung total nilai
  const totalNilai = data.reduce((acc, curr) => acc + (curr.harga || 0), 0);

  // Buat worksheet diawali dengan Header Informasi Sekolah
  const headerAoa = [
    ['PEMERINTAH PROVINSI LAMPUNG - DINAS PENDIDIKAN DAN KEBUDAYAAN'],
    ['SMK NEGERI 1 SIMPANG PEMATANG - KABUPATEN MESUJI'],
    ['BUKU INVENTARIS ASET TETAP (KARTU INVENTARIS BARANG / KIB)'],
    [`Filter / Lingkup: ${filterTitle} | Tanggal Ekspor: ${nowDisplay}`],
    [],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(headerAoa);

  // Tambahkan tabel JSON data aset mulai baris ke-6
  XLSX.utils.sheet_add_json(worksheet, rows, { origin: 'A6' });

  // Tambahkan baris TOTAL di bawah tabel
  const lastRowIndex = 6 + rows.length + 1;
  XLSX.utils.sheet_add_aoa(
    worksheet,
    [
      ['', '', '', '', '', '', '', 'TOTAL NILAI ASET:', totalNilai],
    ],
    { origin: `A${lastRowIndex}` }
  );

  // Atur lebar kolom agar rapi saat dibuka di Microsoft Excel
  worksheet['!cols'] = [
    { wch: 6 },  // No
    { wch: 18 }, // Kode Barang
    { wch: 35 }, // Nama Barang
    { wch: 22 }, // Kategori
    { wch: 30 }, // Ruangan
    { wch: 15 }, // Tgl Pengadaan
    { wch: 15 }, // Kondisi
    { wch: 18 }, // Sumber Dana
    { wch: 22 }, // Nilai Perolehan
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'KIB Aset Tetap');

  // Trigger download file .xlsx
  XLSX.writeFile(
    workbook,
    `Laporan_KIB_Aset_SMKN1_Simpang_Pematang_${currentDate}.xlsx`
  );
};

export const exportDashboardSummaryToExcel = (
  stats: {
    totalNilaiAset: number;
    totalUnit: number;
    bhpLowStock: number;
    asetPerbaikan: number;
  },
  kondisi: { baik: number; rusakRingan: number; rusakBerat: number },
  recentActivity: any[]
) => {
  const currentDate = dayjs().format('DD-MM-YYYY');
  const nowDisplay = dayjs().format('DD MMMM YYYY');

  // Sheet 1: Ringkasan Eksekutif
  const summaryAoa = [
    ['PEMERINTAH PROVINSI LAMPUNG - DINAS PENDIDIKAN DAN KEBUDAYAAN'],
    ['SMK NEGERI 1 SIMPANG PEMATANG'],
    ['LAPORAN EKSEKUTIF MANAJEMEN DAN MONITORING ASET SEKOLAH'],
    [`Tanggal Rekapitulasi: ${nowDisplay}`],
    [],
    ['METRIK UTAMA', 'NILAI / JUMLAH', 'SATUAN'],
    ['Total Nilai Aset Terdaftar', stats.totalNilaiAset, 'Rupiah (IDR)'],
    ['Total Populasi Unit Aset', stats.totalUnit, 'Unit Barang'],
    ['Aset Sedang Dalam Pemeliharaan/Perbaikan', stats.asetPerbaikan, 'Unit Barang'],
    ['Item BHP Stok Menipis (Di Bawah Batas)', stats.bhpLowStock, 'Jenis Barang'],
    [],
    ['STATUS KONDISI ASET FISIK', 'JUMLAH UNIT', 'PERSENTASE'],
    [
      'Kondisi Baik',
      kondisi.baik,
      stats.totalUnit ? `${((kondisi.baik / stats.totalUnit) * 100).toFixed(1)}%` : '0%',
    ],
    [
      'Kondisi Rusak Ringan',
      kondisi.rusakRingan,
      stats.totalUnit ? `${((kondisi.rusakRingan / stats.totalUnit) * 100).toFixed(1)}%` : '0%',
    ],
    [
      'Kondisi Rusak Berat',
      kondisi.rusakBerat,
      stats.totalUnit ? `${((kondisi.rusakBerat / stats.totalUnit) * 100).toFixed(1)}%` : '0%',
    ],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryAoa);
  wsSummary['!cols'] = [{ wch: 45 }, { wch: 22 }, { wch: 20 }];

  // Sheet 2: Aktivitas Terkini
  const actRows = (recentActivity || []).map((act, i) => ({
    'No': i + 1,
    'Tanggal': act.tanggal,
    'Kode Aset': act.kodeAset,
    'Nama Barang': act.namaAset,
    'Jenis Transaksi': act.jenis,
    'Status': act.status,
    'Petugas/Penanggung Jawab': act.petugas,
  }));

  const wsActivity = XLSX.utils.json_to_sheet(actRows);
  wsActivity['!cols'] = [
    { wch: 6 },
    { wch: 15 },
    { wch: 18 },
    { wch: 30 },
    { wch: 20 },
    { wch: 15 },
    { wch: 25 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, wsSummary, 'Ringkasan Eksekutif');
  XLSX.utils.book_append_sheet(workbook, wsActivity, 'Log Mutasi Terkini');

  XLSX.writeFile(
    workbook,
    `Rekapitulasi_Eksekutif_Aset_SMKN1_SimpangPematang_${currentDate}.xlsx`
  );
};

export const exportBhpToExcel = (dataStok: any[], dataRiwayat: any[]) => {
  const currentDate = dayjs().format('DD-MM-YYYY');
  const nowDisplay = dayjs().format('DD MMMM YYYY');

  // Sheet 1: Stok Gudang
  const headerStok = [
    ['PEMERINTAH PROVINSI LAMPUNG - DINAS PENDIDIKAN DAN KEBUDAYAAN'],
    ['SMK NEGERI 1 SIMPANG PEMATANG'],
    ['LAPORAN DAFTAR STOK BARANG HABIS PAKAI (BHP) GUDANG'],
    [`Tanggal Rekapitulasi: ${nowDisplay}`],
    [],
  ];
  const wsStok = XLSX.utils.aoa_to_sheet(headerStok);

  const stokRows = dataStok.map((s, idx) => ({
    'No': idx + 1,
    'Kode BHP': s.kodeBHP,
    'Nama Barang': s.namaBarang,
    'Satuan': s.satuan,
    'Stok Saat Ini': s.stokSaatIni,
    'Stok Minimal': s.stokMinimal,
    'Status': s.status,
  }));

  XLSX.utils.sheet_add_json(wsStok, stokRows, { origin: 'A6' });
  wsStok['!cols'] = [
    { wch: 6 },
    { wch: 18 },
    { wch: 32 },
    { wch: 15 },
    { wch: 15 },
    { wch: 15 },
    { wch: 15 },
  ];

  // Sheet 2: Mutasi Masuk/Keluar
  const headerRiwayat = [
    ['PEMERINTAH PROVINSI LAMPUNG - DINAS PENDIDIKAN DAN KEBUDAYAAN'],
    ['SMK NEGERI 1 SIMPANG PEMATANG'],
    ['LOG MUTASI TRANSAKSI BHP (BARANG MASUK / KELUAR)'],
    [`Tanggal Rekapitulasi: ${nowDisplay}`],
    [],
  ];
  const wsRiwayat = XLSX.utils.aoa_to_sheet(headerRiwayat);

  const riwayatRows = dataRiwayat.map((r, idx) => ({
    'No': idx + 1,
    'Tanggal Transaksi': r.tanggal,
    'Kode BHP': r.kodeBHP,
    'Nama Barang': r.namaBarang,
    'Jenis Mutasi': r.jenis,
    'Jumlah (Qty)': r.qty,
    'Unit Peminta': r.unitPeminta || '-',
    'Keterangan': r.keterangan || '-',
  }));

  XLSX.utils.sheet_add_json(wsRiwayat, riwayatRows, { origin: 'A6' });
  wsRiwayat['!cols'] = [
    { wch: 6 },
    { wch: 18 },
    { wch: 18 },
    { wch: 30 },
    { wch: 15 },
    { wch: 15 },
    { wch: 25 },
    { wch: 30 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, wsStok, 'Stok Gudang');
  XLSX.utils.book_append_sheet(workbook, wsRiwayat, 'Riwayat Transaksi Mutasi');

  XLSX.writeFile(
    workbook,
    `Laporan_Stok_BHP_SMKN1_SimpangPematang_${currentDate}.xlsx`
  );
};

