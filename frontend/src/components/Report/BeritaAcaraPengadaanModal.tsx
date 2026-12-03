import React, { useRef } from 'react';
import { Modal, Button, Space, Typography } from 'antd';
import { PrinterOutlined, FileTextOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Text } = Typography;

export interface PengadaanPrintData {
  nomorUsulan: string;
  tanggalPengajuan: string;
  namaBarang: string;
  qty: number;
  satuan: string;
  estimasiHarga: number;
  unitPengaju: string;
  status: string;
  kodePenerimaan?: string;
  tanggalTerima?: string;
  qtyDiterima?: number;
  kondisiBarang?: string;
  namaPenerima?: string;
  catatanPenerimaan?: string;
}

interface BeritaAcaraPengadaanModalProps {
  open: boolean;
  onClose: () => void;
  data: PengadaanPrintData | null;
}

const formatRupiah = (val: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(val || 0);

const BeritaAcaraPengadaanModal: React.FC<BeritaAcaraPengadaanModalProps> = ({
  open,
  onClose,
  data,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!data) return null;

  const isPenerimaan = data.status === 'Penerimaan';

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
          <title>${isPenerimaan ? 'Berita Acara Penerimaan Barang' : 'Surat Usulan Pengadaan'} - ${data.nomorUsulan}</title>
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
          <span>
            {isPenerimaan
              ? 'Berita Acara Penerimaan Barang (BAPB)'
              : 'Surat Usulan Pengadaan Barang'}
          </span>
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

          {/* JUDUL DOKUMEN */}
          <div style={{ textAlign: 'center', margin: '14px 0 18px' }}>
            <div style={{ fontSize: 14.5, fontWeight: 'bold', textDecoration: 'underline', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              {isPenerimaan
                ? 'Berita Acara Penerimaan Barang (BAPB)'
                : 'Surat Usulan Pengadaan Sarana & Prasarana'}
            </div>
            <div style={{ fontSize: 11.5, color: '#334155', marginTop: 4 }}>
              Nomor Usulan:{' '}
              <Text strong style={{ fontFamily: 'monospace', fontSize: 12 }}>
                {data.nomorUsulan}
              </Text>
              {isPenerimaan && data.kodePenerimaan ? ` | Kode Terima: ${data.kodePenerimaan}` : ''}
            </div>
          </div>

          {/* PARAGRAF PEMBUKA */}
          <p style={{ fontSize: 12.5, textAlign: 'justify', marginBottom: 14 }}>
            {isPenerimaan
              ? `Pada hari ini, ${dayjs(data.tanggalTerima || new Date()).format('DD MMMM YYYY')}, telah dilakukan pemeriksaan dan serah terima fisik barang hasil pengadaan untuk keperluan ${data.unitPengaju} di SMK Negeri 1 Simpang Pematang dengan rincian sebagai berikut:`
              : `Dengan hormat, bersama ini kami mengajukan usulan pengadaan sarana dan prasarana untuk mendukung kegiatan operasional pada ${data.unitPengaju} di SMK Negeri 1 Simpang Pematang dengan rincian sebagai berikut:`}
          </p>

          {/* INFORMASI RINGKAS */}
          <table style={{ width: '100%', marginBottom: 14, fontSize: 12.5, borderCollapse: 'collapse', tableLayout: 'fixed' }}>
            <tbody>
              <tr>
                <td style={{ width: '28%', padding: '3px 6px 3px 0', color: '#334155' }}>Unit Pengaju</td>
                <td style={{ width: '3%' }}>:</td>
                <td style={{ width: '69%', fontWeight: 700 }}>{data.unitPengaju}</td>
              </tr>
              <tr>
                <td style={{ padding: '3px 6px 3px 0', color: '#334155' }}>Tanggal Pengajuan</td>
                <td>:</td>
                <td>{dayjs(data.tanggalPengajuan).format('DD MMMM YYYY')}</td>
              </tr>
              <tr>
                <td style={{ padding: '3px 6px 3px 0', color: '#334155' }}>Status Pengadaan</td>
                <td>:</td>
                <td style={{ fontWeight: 700 }}>{data.status}</td>
              </tr>
              {isPenerimaan && data.namaPenerima && (
                <tr>
                  <td style={{ padding: '3px 6px 3px 0', color: '#334155' }}>Penerima Barang</td>
                  <td>:</td>
                  <td>{data.namaPenerima}</td>
                </tr>
              )}
            </tbody>
          </table>

          {/* TABEL RINCIAN BARANG */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              margin: '14px 0',
              fontSize: 12,
              tableLayout: 'fixed',
            }}
          >
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                <th style={{ border: '1px solid #000', padding: '7px 6px', textAlign: 'center', width: '7%' }}>No</th>
                <th style={{ border: '1px solid #000', padding: '7px 8px', textAlign: 'left', width: '39%' }}>Nama Barang / Spesifikasi</th>
                <th style={{ border: '1px solid #000', padding: '7px 6px', textAlign: 'center', width: '16%' }}>Jumlah</th>
                <th style={{ border: '1px solid #000', padding: '7px 6px', textAlign: 'center', width: '16%' }}>Kondisi</th>
                <th style={{ border: '1px solid #000', padding: '7px 8px', textAlign: 'right', width: '22%' }}>Estimasi / Nilai</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ border: '1px solid #000', padding: '8px 6px', textAlign: 'center' }}>1</td>
                <td style={{ border: '1px solid #000', padding: '8px', fontWeight: 700 }}>{data.namaBarang}</td>
                <td style={{ border: '1px solid #000', padding: '8px 6px', textAlign: 'center' }}>
                  {isPenerimaan && data.qtyDiterima ? `${data.qtyDiterima} ${data.satuan}` : `${data.qty} ${data.satuan}`}
                </td>
                <td style={{ border: '1px solid #000', padding: '8px 6px', textAlign: 'center' }}>
                  {data.kondisiBarang || 'Baik / Baru'}
                </td>
                <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'right', fontWeight: 700 }}>
                  {formatRupiah(data.estimasiHarga)}
                </td>
              </tr>
            </tbody>
          </table>

          {data.catatanPenerimaan && (
            <div
              className="no-break"
              style={{
                fontSize: 11.5,
                background: '#f8fafc',
                border: '1px dashed #64748b',
                padding: '8px 12px',
                borderRadius: 4,
                marginTop: 10,
              }}
            >
              <strong>Catatan:</strong> {data.catatanPenerimaan}
            </div>
          )}

          {/* TANDA TANGAN */}
          <div
            className="no-break"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 30,
              textAlign: 'center',
              fontSize: 12,
              gap: 16,
            }}
          >
            <div style={{ width: '44%' }}>
              <div>Mengetahui,</div>
              <div>Kepala SMK Negeri 1 Simpang Pematang</div>
              <div style={{ height: 56 }} />
              <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>Drs. SUWARNO, M.Pd.</div>
              <div style={{ fontSize: 10.5, color: '#475569' }}>NIP. 19680512 199412 1 002</div>
            </div>
            <div style={{ width: '44%' }}>
              <div>Simpang Pematang, {dayjs().format('DD MMMM YYYY')}</div>
              <div>{isPenerimaan ? 'Penerima / Pengurus Barang,' : `Pemohon (${data.unitPengaju}),`}</div>
              <div style={{ height: 56 }} />
              <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>
                {isPenerimaan ? (data.namaPenerima || 'HENDRIYANTO, S.Kom.') : 'Kepala Unit / Sarpras'}
              </div>
              <div style={{ fontSize: 10.5, color: '#475569' }}>
                {isPenerimaan ? 'Pengurus Barang Sekolah' : data.unitPengaju}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default BeritaAcaraPengadaanModal;
