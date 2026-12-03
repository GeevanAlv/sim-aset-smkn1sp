import React, { useRef } from 'react';
import { Modal, Button, Space, Typography } from 'antd';
import { PrinterOutlined, FileTextOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Text } = Typography;

export interface PeminjamanPrintData {
  noTransaksi: string;
  peminjam: string;
  jabatanUnit: string;
  noHp?: string;
  kodeAset: string;
  namaAset: string;
  tanggalPinjam: string;
  estimasiKembali: string;
  tujuan: string;
  catatan?: string;
  kondisiAwal?: string;
}

interface BuktiPeminjamanModalProps {
  open: boolean;
  onClose: () => void;
  data: PeminjamanPrintData | null;
}

const BuktiPeminjamanModal: React.FC<BuktiPeminjamanModalProps> = ({
  open,
  onClose,
  data,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!data) return null;

  const handlePrint = () => {
    const printContent = printAreaRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank', 'width=850,height=950');
    if (!printWindow) {
      window.print();
      return;
    }

    const origin = window.location.origin;
    const htmlWithAbsLogo = printContent.innerHTML.replace(
      /src="\/logo-sekolah\.png"/g,
      `src="${origin}/logo-sekolah.png"`
    );

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <title>Surat Bukti Peminjaman - ${data.noTransaksi}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 0;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            html {
              width: 100%;
              margin: 0;
              padding: 0;
            }
            body {
              width: 100%;
              margin: 0;
              padding: 14mm 15mm;
              font-family: "Times New Roman", Times, serif;
              color: #000;
              background: #fff;
              font-size: 11.5pt;
              line-height: 1.45;
            }
            .print-sheet {
              width: 100% !important;
              max-width: 100% !important;
              padding: 0 !important;
              margin: 0 !important;
              border: none !important;
              box-shadow: none !important;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              table-layout: fixed;
            }
            td, th {
              word-wrap: break-word;
              overflow-wrap: break-word;
            }
            .no-break {
              page-break-inside: avoid;
              break-inside: avoid;
            }
          </style>
        </head>
        <body>
          ${htmlWithAbsLogo}
          <script>
            (function() {
              var printed = false;
              function doPrint() {
                if (printed) return;
                printed = true;
                window.focus();
                window.print();
                setTimeout(function() { window.close(); }, 400);
              }
              window.onload = function() {
                setTimeout(doPrint, 200);
              };
              setTimeout(doPrint, 1000);
            })();
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <Modal
      title={
        <Space>
          <FileTextOutlined style={{ color: '#1e3a8a' }} />
          <span>Surat Bukti Peminjaman Aset Sekolah</span>
        </Space>
      }
      open={open}
      onCancel={onClose}
      width={780}
      style={{ top: 20, maxWidth: 'calc(100vw - 24px)' }}
      footer={[
        <Button key="close" onClick={onClose}>
          Tutup
        </Button>,
        <Button
          key="print"
          type="primary"
          icon={<PrinterOutlined />}
          onClick={handlePrint}
        >
          Cetak Dokumen / PDF
        </Button>,
      ]}
    >
      <div
        style={{
          background: '#f1f5f9',
          padding: 12,
          borderRadius: 10,
          maxHeight: '72vh',
          overflowY: 'auto',
          overflowX: 'auto',
        }}
      >
        <div
          ref={printAreaRef}
          className="print-sheet"
          style={{
            padding: '28px 32px',
            background: '#fff',
            border: '1px solid #cbd5e1',
            borderRadius: 6,
            color: '#000',
            fontFamily: '"Times New Roman", Times, serif',
            width: '210mm',
            maxWidth: '100%',
            minWidth: 620,
            margin: '0 auto',
            boxSizing: 'border-box',
          }}
        >
          {/* KOP SURAT SEKOLAH */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 16,
              borderBottom: '3px double #000',
              paddingBottom: 10,
              marginBottom: 18,
            }}
          >
            <img
              src="/logo-sekolah.png"
              alt="Logo SMKN 1 Simpang Pematang"
              style={{ width: 68, height: 68, objectFit: 'contain', flexShrink: 0 }}
            />
            <div style={{ textAlign: 'center', flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.4px', lineHeight: 1.3 }}>
                Pemerintah Provinsi Lampung
              </div>
              <div style={{ fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.4px', lineHeight: 1.3 }}>
                Dinas Pendidikan dan Kebudayaan
              </div>
              <div style={{ fontSize: 17, fontWeight: 'bold', color: '#0f172a', margin: '3px 0', letterSpacing: '0.5px' }}>
                SMK NEGERI 1 SIMPANG PEMATANG
              </div>
              <div style={{ fontSize: 10.5, color: '#334155', lineHeight: 1.3 }}>
                NPSN: 10814660 | Jl. Raya Simpang Pematang, Kec. Simpang Pematang, Kab. Mesuji, Lampung 34699
              </div>
            </div>
          </div>

          {/* JUDUL SURAT */}
          <div style={{ textAlign: 'center', margin: '14px 0 18px' }}>
            <div style={{ fontSize: 14.5, fontWeight: 'bold', textDecoration: 'underline', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              Surat Bukti Peminjaman Sarana &amp; Prasarana
            </div>
            <div style={{ fontSize: 11.5, color: '#334155', marginTop: 4 }}>
              Nomor Transaksi:{' '}
              <Text strong style={{ fontFamily: 'monospace', fontSize: 12 }}>
                {data.noTransaksi}
              </Text>
            </div>
          </div>

          {/* DATA PEMINJAM */}
          <table style={{ width: '100%', marginBottom: 16, fontSize: 12.5, borderCollapse: 'collapse', tableLayout: 'fixed' }}>
            <tbody>
              <tr>
                <td style={{ width: '28%', padding: '4px 6px 4px 0', color: '#334155', verticalAlign: 'top' }}>Nama Peminjam</td>
                <td style={{ width: '3%', padding: '4px 0', verticalAlign: 'top' }}>:</td>
                <td style={{ width: '69%', padding: '4px 0', fontWeight: 700, verticalAlign: 'top' }}>{data.peminjam}</td>
              </tr>
              <tr>
                <td style={{ padding: '4px 6px 4px 0', color: '#334155', verticalAlign: 'top' }}>Jabatan / Unit / Kelas</td>
                <td style={{ padding: '4px 0', verticalAlign: 'top' }}>:</td>
                <td style={{ padding: '4px 0', verticalAlign: 'top' }}>{data.jabatanUnit}</td>
              </tr>
              {data.noHp && (
                <tr>
                  <td style={{ padding: '4px 6px 4px 0', color: '#334155', verticalAlign: 'top' }}>No. HP / Kontak</td>
                  <td style={{ padding: '4px 0', verticalAlign: 'top' }}>:</td>
                  <td style={{ padding: '4px 0', verticalAlign: 'top' }}>{data.noHp}</td>
                </tr>
              )}
              <tr>
                <td style={{ padding: '4px 6px 4px 0', color: '#334155', verticalAlign: 'top' }}>Tanggal Pinjam</td>
                <td style={{ padding: '4px 0', verticalAlign: 'top' }}>:</td>
                <td style={{ padding: '4px 0', verticalAlign: 'top' }}>
                  {dayjs(data.tanggalPinjam).format('DD MMMM YYYY')}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 6px 4px 0', color: '#334155', verticalAlign: 'top' }}>Batas Pengembalian</td>
                <td style={{ padding: '4px 0', verticalAlign: 'top' }}>:</td>
                <td style={{ padding: '4px 0', fontWeight: 700, color: '#b91c1c', verticalAlign: 'top' }}>
                  {dayjs(data.estimasiKembali).format('DD MMMM YYYY')}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '4px 6px 4px 0', color: '#334155', verticalAlign: 'top' }}>Keperluan / Tujuan</td>
                <td style={{ padding: '4px 0', verticalAlign: 'top' }}>:</td>
                <td style={{ padding: '4px 0', verticalAlign: 'top', wordBreak: 'break-word' }}>{data.tujuan}</td>
              </tr>
              {data.catatan && (
                <tr>
                  <td style={{ padding: '4px 6px 4px 0', color: '#334155', verticalAlign: 'top' }}>Catatan</td>
                  <td style={{ padding: '4px 0', verticalAlign: 'top' }}>:</td>
                  <td style={{ padding: '4px 0', verticalAlign: 'top', wordBreak: 'break-word' }}>{data.catatan}</td>
                </tr>
              )}
            </tbody>
          </table>

          {/* TABEL BARANG */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              margin: '14px 0',
              fontSize: 12.5,
              tableLayout: 'fixed',
            }}
          >
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                <th style={{ border: '1px solid #000', padding: '7px 6px', textAlign: 'center', width: '7%' }}>No</th>
                <th style={{ border: '1px solid #000', padding: '7px 8px', textAlign: 'left', width: '24%' }}>Kode Barang</th>
                <th style={{ border: '1px solid #000', padding: '7px 8px', textAlign: 'left', width: '46%' }}>Nama Sarana / Alat</th>
                <th style={{ border: '1px solid #000', padding: '7px 6px', textAlign: 'center', width: '23%' }}>Kondisi Awal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ border: '1px solid #000', padding: '8px 6px', textAlign: 'center' }}>1</td>
                <td style={{ border: '1px solid #000', padding: '8px', fontFamily: 'monospace', wordBreak: 'break-all' }}>{data.kodeAset}</td>
                <td style={{ border: '1px solid #000', padding: '8px', fontWeight: 700, wordBreak: 'break-word' }}>{data.namaAset}</td>
                <td style={{ border: '1px solid #000', padding: '8px 6px', textAlign: 'center' }}>
                  {data.kondisiAwal || 'Baik / Lengkap'}
                </td>
              </tr>
            </tbody>
          </table>

          {/* PERNYATAAN & KETENTUAN */}
          <div
            className="no-break"
            style={{
              fontSize: 11,
              color: '#1e293b',
              background: '#f8fafc',
              border: '1px dashed #64748b',
              padding: '10px 14px',
              borderRadius: 4,
              marginTop: 14,
            }}
          >
            <strong>Ketentuan Peminjaman:</strong>
            <ol style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              <li>Peminjam wajib menjaga kebersihan, keselamatan, dan kelengkapan barang.</li>
              <li>Barang wajib dikembalikan tepat waktu sesuai tanggal estimasi di atas.</li>
              <li>Kerusakan atau kehilangan akibat kelalaian peminjam menjadi tanggung jawab penuh peminjam.</li>
            </ol>
          </div>

          {/* TANDA TANGAN */}
          <div
            className="no-break"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 28,
              textAlign: 'center',
              fontSize: 12,
              gap: 16,
            }}
          >
            <div style={{ width: '44%' }}>
              <div>&nbsp;</div>
              <div>Peminjam,</div>
              <div style={{ height: 56 }} />
              <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>{data.peminjam}</div>
              <div style={{ fontSize: 10.5, color: '#475569' }}>{data.jabatanUnit || 'NIP / NIS'}</div>
            </div>
            <div style={{ width: '44%' }}>
              <div>Simpang Pematang, {dayjs().format('DD MMMM YYYY')}</div>
              <div>Petugas Pengelola Sarpras,</div>
              <div style={{ height: 56 }} />
              <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>Staf Sarpras SMKN 1 SP</div>
              <div style={{ fontSize: 10.5, color: '#475569' }}>Petugas Inventaris Sekolah</div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default BuktiPeminjamanModal;
