import React, { useRef } from 'react';
import { Modal, Button, Space, Tag, Typography, Divider } from 'antd';
import { PrinterOutlined, FileExcelOutlined, FilePdfOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { exportAsetTetapToExcel, type AsetExportRow } from '../../utils/exportExcel';

const { Text } = Typography;

export interface PenanggungJawabSign {
  nama: string;
  nip?: string;
  jabatan?: string;
}

interface OfficialReportModalProps {
  open: boolean;
  onClose: () => void;
  data: AsetExportRow[];
  filterTitle?: string;
  reportType?: 'KIB' | 'KIR';
  penanggungJawab?: PenanggungJawabSign | null;
}

const OfficialReportModal: React.FC<OfficialReportModalProps> = ({
  open,
  onClose,
  data,
  filterTitle = 'Semua Ruangan & Kategori',
  reportType = 'KIB',
  penanggungJawab = null,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);

  const totalNilai = data.reduce((acc, curr) => acc + (curr.harga || 0), 0);
  const totalBaik = data.filter((d) => d.kondisi === 'Baik').length;
  const totalRusakRingan = data.filter((d) => d.kondisi === 'Rusak Ringan').length;
  const totalRusakBerat = data.filter((d) => d.kondisi === 'Rusak Berat').length;

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(val || 0);

  const handlePrint = () => {
    const printContent = printAreaRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank', 'width=1100,height=850');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Buku Inventaris Aset Tetap (KIB) - SMKN 1 Simpang Pematang</title>
          <style>
            @page {
              size: A4 landscape;
              margin: 0;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body {
              font-family: "Times New Roman", Times, serif;
              color: #000;
              margin: 0;
              padding: 12mm 12mm 14mm 12mm;
              font-size: 11pt;
            }
            .kop-container {
              text-align: center;
              border-bottom: 3px double #000;
              padding-bottom: 8px;
              margin-bottom: 16px;
            }
            .kop-instansi {
              font-size: 13pt;
              font-weight: bold;
              text-transform: uppercase;
              margin: 0;
              line-height: 1.2;
            }
            .kop-sekolah {
              font-size: 16pt;
              font-weight: bold;
              text-transform: uppercase;
              margin: 3px 0;
              letter-spacing: 0.5px;
            }
            .kop-alamat {
              font-size: 9pt;
              margin: 0;
              color: #333;
            }
            .doc-title {
              text-align: center;
              font-size: 13pt;
              font-weight: bold;
              text-transform: uppercase;
              text-decoration: underline;
              margin: 14px 0 4px 0;
            }
            .doc-meta {
              text-align: center;
              font-size: 10pt;
              margin-bottom: 16px;
            }
            table.report-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 16px;
              font-size: 9.5pt;
            }
            table.report-table th, table.report-table td {
              border: 1px solid #000;
              padding: 5px 6px;
              vertical-align: middle;
            }
            table.report-table th {
              background-color: #f2f2f2;
              font-weight: bold;
              text-align: center;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .font-mono { font-family: monospace; font-size: 9pt; }
            .rekap-box {
              display: flex;
              justify-content: space-between;
              font-size: 10pt;
              margin-top: 10px;
              margin-bottom: 25px;
              page-break-inside: avoid;
            }
            .ttd-container {
              display: flex;
              justify-content: space-between;
              margin-top: 30px;
              page-break-inside: avoid;
              font-size: 10.5pt;
            }
            .ttd-box {
              width: 320px;
              text-align: center;
            }
            .ttd-space {
              height: 70px;
            }
            .ttd-name {
              font-weight: bold;
              text-decoration: underline;
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
          <script>
            window.onload = function() {
              window.focus();
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleExportExcel = () => {
    exportAsetTetapToExcel(data, filterTitle);
  };

  return (
    <Modal
      title={
        <div className="flex items-center gap-2 text-blue-900 font-bold">
          <FilePdfOutlined className="text-xl text-red-600" />
          <span>Pratinjau Dokumen Laporan KIB Resmi (Standar Dinas Pendidikan)</span>
        </div>
      }
      open={open}
      onCancel={onClose}
      width={1000}
      style={{ top: 20 }}
      footer={[
        <Button key="close" onClick={onClose}>
          Tutup
        </Button>,
        <Button
          key="excel"
          icon={<FileExcelOutlined />}
          onClick={handleExportExcel}
          className="text-emerald-700 border-emerald-500 hover:text-emerald-800 hover:border-emerald-700"
        >
          Unduh Excel (.xlsx)
        </Button>,
        <Button
          key="print"
          type="primary"
          icon={<PrinterOutlined />}
          onClick={handlePrint}
          className="bg-blue-600 hover:bg-blue-700"
        >
          Cetak Dokumen / Simpan PDF
        </Button>,
      ]}
    >
      <div className="bg-gray-100 p-4 rounded-lg max-h-[70vh] overflow-y-auto">
        {/* Printable Area */}
        <div
          ref={printAreaRef}
          className="bg-white p-8 shadow rounded border border-gray-300 text-black font-serif"
          style={{ minWidth: '850px' }}
        >
          {/* ── Kop Surat Resmi ── */}
          <div className="kop-container border-b-4 border-double border-black pb-2 mb-4" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
            <img
              src="/logo-sekolah.png"
              alt="Logo SMKN 1 Simpang Pematang"
              style={{ width: 75, height: 75, objectFit: 'contain', flexShrink: 0 }}
            />
            <div className="text-center" style={{ flex: 1 }}>
              <h4 className="kop-instansi text-sm font-bold uppercase m-0 leading-tight">
                Pemerintah Provinsi Lampung
              </h4>
              <h4 className="kop-instansi text-sm font-bold uppercase m-0 leading-tight">
                Dinas Pendidikan dan Kebudayaan
              </h4>
              <h2 className="kop-sekolah text-lg font-extrabold uppercase my-1 tracking-wider text-blue-950">
                SMK NEGERI 1 SIMPANG PEMATANG
              </h2>
              <p className="kop-alamat text-xs text-gray-700 m-0">
                NPSN: 10814660 | Alamat: Jl. Simpang Pematang, Kec. Simpang Pematang, Kab. Mesuji, Lampung 34699
              </p>
            </div>
          </div>

          {/* ── Judul Laporan ── */}
          <div className="text-center my-3">
            <h3 className="doc-title text-base font-bold underline uppercase m-0 tracking-wide">
              {reportType === 'KIR'
                ? 'Kartu Inventaris Ruangan (KIR)'
                : 'Buku Inventaris Aset Tetap (Kartu Inventaris Barang / KIB)'}
            </h3>
            <p className="doc-meta text-xs text-gray-600 mt-1 mb-3">
              {reportType === 'KIR' ? 'Ruangan' : 'Lingkup'}: <strong>{filterTitle}</strong> | Tanggal Laporan:{' '}
              {dayjs().format('DD MMMM YYYY')}
            </p>
          </div>

          {/* ── Tabel KIB ── */}
          <table className="report-table w-full border-collapse border border-black text-xs my-2">
            <thead>
              <tr className="bg-gray-100 text-center font-bold">
                <th className="border border-black p-2 w-10">No</th>
                <th className="border border-black p-2 w-28">Kode Barang</th>
                <th className="border border-black p-2">Nama Barang / Spesifikasi</th>
                <th className="border border-black p-2 w-28">Kategori</th>
                <th className="border border-black p-2 w-36">Ruangan / Lokasi</th>
                <th className="border border-black p-2 w-24">Tgl Pengadaan</th>
                <th className="border border-black p-2 w-20">Kondisi</th>
                <th className="border border-black p-2 w-32">Harga Perolehan</th>
              </tr>
            </thead>
            <tbody>
              {data.length === 0 ? (
                <tr>
                  <td colSpan={8} className="border border-black text-center p-4 text-gray-500 italic">
                    Tidak ada data aset untuk kriteria ini.
                  </td>
                </tr>
              ) : (
                data.map((item, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="border border-black p-1.5 text-center">{idx + 1}</td>
                    <td className="border border-black p-1.5 font-mono text-center font-semibold text-blue-900">
                      {item.kodeBarang}
                    </td>
                    <td className="border border-black p-1.5 font-medium">{item.namaAset}</td>
                    <td className="border border-black p-1.5">{item.kategoriNama}</td>
                    <td className="border border-black p-1.5 text-gray-700">{item.ruanganNama}</td>
                    <td className="border border-black p-1.5 text-center">
                      {item.tanggalPengadaan ? dayjs(item.tanggalPengadaan).format('DD/MM/YYYY') : '-'}
                    </td>
                    <td className="border border-black p-1.5 text-center font-semibold">
                      {item.kondisi}
                    </td>
                    <td className="border border-black p-1.5 text-right font-semibold">
                      {formatRupiah(item.harga)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {data.length > 0 && (
              <tfoot>
                <tr className="bg-gray-100 font-bold">
                  <td colSpan={7} className="border border-black p-2 text-right uppercase">
                    Total Nilai Akumulasi Aset:
                  </td>
                  <td className="border border-black p-2 text-right text-blue-950 font-bold">
                    {formatRupiah(totalNilai)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>

          {/* ── Ringkasan Rekapitulasi Fisik ── */}
          <div className="rekap-box flex justify-between text-xs my-3 bg-gray-50 p-2.5 border border-gray-400 rounded">
            <div>
              <strong>Total Populasi Barang:</strong> {data.length} unit aset
            </div>
            <div>
              <strong>Rincian Fisik:</strong> Baik: {totalBaik} unit | Rusak Ringan:{' '}
              {totalRusakRingan} unit | Rusak Berat: {totalRusakBerat} unit
            </div>
            <div>
              <strong>Total Nilai Pembukuan:</strong> {formatRupiah(totalNilai)}
            </div>
          </div>

          {/* ── Kolom Tanda Tangan Resmi Pengesahan ── */}
          <div className="ttd-container flex justify-between mt-8 text-xs pt-4">
            <div className="ttd-box text-center w-72">
              <p className="m-0">Mengetahui,</p>
              <p className="m-0 font-bold">Kepala SMK Negeri 1 Simpang Pematang</p>
              <div className="ttd-space h-16"></div>
              <p className="ttd-name m-0 font-bold underline">Drs. SUWARNO, M.Pd.</p>
              <p className="m-0 text-gray-600">NIP. 19680512 199412 1 002</p>
            </div>

            <div className="ttd-box text-center w-72">
              <p className="m-0">
                Simpang Pematang, {dayjs().format('DD MMMM YYYY')}
              </p>
              <p className="m-0 font-bold">
                {reportType === 'KIR' && penanggungJawab
                  ? penanggungJawab.jabatan || 'Penanggung Jawab Ruangan'
                  : 'Pengurus Barang Milik Sekolah'}
              </p>
              <div className="ttd-space h-16"></div>
              <p className="ttd-name m-0 font-bold underline">
                {reportType === 'KIR' && penanggungJawab
                  ? penanggungJawab.nama
                  : 'HENDRIYANTO, S.Kom.'}
              </p>
              <p className="m-0 text-gray-600">
                {reportType === 'KIR' && penanggungJawab
                  ? `NIP. ${penanggungJawab.nip || '-'}`
                  : 'NIP. 19820315 200902 1 004'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default OfficialReportModal;
