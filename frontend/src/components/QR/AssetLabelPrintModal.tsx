import React, { useRef } from 'react';
import { Modal, Button, Radio, Space, Typography, Tag, Divider } from 'antd';
import { PrinterOutlined, QrcodeOutlined, DownloadOutlined } from '@ant-design/icons';
import QRCode from 'react-qr-code';

const { Text } = Typography;

export interface AssetPrintData {
  kode: string;
  nama: string;
  kategori?: string;
  ruangan?: string;
  tglPengadaan?: string;
}

interface AssetLabelPrintModalProps {
  open: boolean;
  onClose: () => void;
  asset: AssetPrintData | null;
}

const AssetLabelPrintModal: React.FC<AssetLabelPrintModalProps> = ({ open, onClose, asset }) => {
  const [labelSize, setLabelSize] = React.useState<'standard' | 'compact'>('standard');
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!asset) return null;

  const handlePrint = () => {
    const printContent = printAreaRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '', 'width=800,height=600');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>Cetak Label Aset - ${asset.kode}</title>
          <style>
            @page {
              size: auto;
              margin: 10mm;
            }
            body {
              font-family: Arial, sans-serif;
              margin: 0;
              padding: 10px;
              display: flex;
              justify-content: center;
              align-items: center;
            }
            .label-card {
              border: 2px solid #000;
              border-radius: 8px;
              padding: 12px;
              width: ${labelSize === 'standard' ? '360px' : '260px'};
              box-sizing: border-box;
              background: #fff;
            }
            .header-school {
              text-align: center;
              border-bottom: 2px solid #000;
              padding-bottom: 6px;
              margin-bottom: 8px;
            }
            .header-school h3 {
              margin: 0;
              font-size: 13px;
              text-transform: uppercase;
              font-weight: 800;
              letter-spacing: 0.5px;
            }
            .header-school p {
              margin: 2px 0 0 0;
              font-size: 10px;
              font-weight: 600;
              color: #333;
            }
            .body-label {
              display: flex;
              gap: 10px;
              align-items: center;
            }
            .qr-box {
              flex-shrink: 0;
            }
            .info-box {
              flex: 1;
              font-size: 11px;
              line-height: 1.4;
            }
            .info-row {
              margin-bottom: 4px;
            }
            .info-label {
              font-size: 9px;
              color: #555;
              text-transform: uppercase;
              font-weight: bold;
            }
            .info-val {
              font-weight: bold;
              color: #000;
              word-break: break-word;
            }
            .barcode-text {
              font-family: monospace;
              font-size: 12px;
              font-weight: 900;
              letter-spacing: 1px;
            }
            .footer-note {
              margin-top: 8px;
              border-top: 1px dashed #666;
              padding-top: 4px;
              font-size: 8px;
              text-align: center;
              color: #555;
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <Modal
      title={
        <div className="flex items-center gap-2 text-primary font-bold">
          <PrinterOutlined className="text-xl text-purple-600" />
          <span>Cetak Stiker Label Inventaris</span>
        </div>
      }
      open={open}
      onCancel={onClose}
      width={520}
      footer={[
        <Button key="cancel" onClick={onClose}>
          Tutup
        </Button>,
        <Button
          key="print"
          type="primary"
          icon={<PrinterOutlined />}
          onClick={handlePrint}
          className="bg-purple-600 border-purple-600 hover:bg-purple-700"
        >
          Cetak Stiker Sekarang
        </Button>,
      ]}
      centered
    >
      <div className="py-2">
        {/* Pilihan Ukuran Label */}
        <div className="flex justify-between items-center mb-4 bg-gray-50 p-2.5 rounded-lg border border-gray-200">
          <Text strong className="text-xs text-gray-700">Format Ukuran Stiker:</Text>
          <Radio.Group
            value={labelSize}
            onChange={(e) => setLabelSize(e.target.value)}
            size="small"
            optionType="button"
            buttonStyle="solid"
          >
            <Radio.Button value="standard">Standar (8 x 5 cm)</Radio.Button>
            <Radio.Button value="compact">Kecil (6 x 4 cm)</Radio.Button>
          </Radio.Group>
        </div>

        {/* Live Preview Label Stiker */}
        <div className="flex flex-col items-center justify-center p-6 bg-slate-100 rounded-xl border border-dashed border-gray-300">
          <div ref={printAreaRef} className="w-full flex justify-center">
            <div
              className={`label-card bg-white border-2 border-gray-800 rounded-xl p-3 shadow-md ${
                labelSize === 'standard' ? 'w-[360px]' : 'w-[280px]'
              }`}
            >
              {/* Header Label Sekolah */}
              <div className="header-school border-b-2 border-gray-800 pb-2 mb-2" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <img
                  src="/logo-sekolah.png"
                  alt="Logo"
                  style={{ width: labelSize === 'standard' ? 32 : 24, height: labelSize === 'standard' ? 32 : 24, objectFit: 'contain', flexShrink: 0 }}
                />
                <div style={{ textAlign: 'center' }}>
                  <h3 className="m-0 text-xs font-black uppercase text-gray-900 tracking-wider">
                    SMK NEGERI 1 SIMPANG PEMATANG
                  </h3>
                  <p className="m-0 text-[10px] font-semibold text-blue-900">
                    INVENTARIS SARANA &amp; PRASARANA
                  </p>
                </div>
              </div>

              {/* Body: QR Code + Info Singkat */}
              <div className="body-label flex gap-3 items-center">
                <div className="qr-box p-1 bg-white border border-gray-300 rounded flex-shrink-0">
                  <QRCode
                    value={asset.kode}
                    size={labelSize === 'standard' ? 95 : 75}
                    fgColor="#000000"
                    level="M"
                  />
                </div>
                <div className="info-box flex-1 text-xs">
                  <div className="info-row mb-1">
                    <div className="info-label text-[9px] text-gray-500 uppercase font-bold">KODE BARANG</div>
                    <div className="barcode-text font-mono font-black text-sm text-blue-800">{asset.kode}</div>
                  </div>
                  <div className="info-row">
                    <div className="info-label text-[9px] text-gray-500 uppercase font-bold">NAMA ASET</div>
                    <div className="info-val font-bold text-gray-900 line-clamp-2">{asset.nama}</div>
                  </div>
                </div>
              </div>

              {/* Footer Label */}
              <div className="footer-note mt-2 pt-1 border-t border-dashed border-gray-400 text-[8px] text-center text-gray-500">
                DILARANG MEMINDAHKAN / MERUSAK LABEL INI
              </div>
            </div>
          </div>

          <Text className="text-xs text-gray-500 mt-4 italic">
            *Pratinjau di atas sesuai dengan ukuran cetak stiker thermal / kertas stiker A4.
          </Text>
        </div>
      </div>
    </Modal>
  );
};

export default AssetLabelPrintModal;
