import React, { useRef } from 'react';
import { Modal, Button, Typography, Space, Row, Col } from 'antd';
import { PrinterOutlined, AppstoreOutlined } from '@ant-design/icons';
import QRCode from 'react-qr-code';

const { Title, Text } = Typography;

export interface BulkAssetItem {
  id: number;
  kodeBarang: string;
  namaAset: string;
  ruanganNama: string;
  kategoriNama: string;
}

interface BulkAssetLabelPrintModalProps {
  open: boolean;
  onClose: () => void;
  assets: BulkAssetItem[];
}

const BulkAssetLabelPrintModal: React.FC<BulkAssetLabelPrintModalProps> = ({
  open,
  onClose,
  assets,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const printContent = printAreaRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '', 'width=900,height=900');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Cetak Massal Label Stiker QR Aset - SMKN 1 Simpang Pematang</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm;
            }
            body {
              font-family: Arial, sans-serif;
              color: #000;
              margin: 0;
              padding: 0;
            }
            .sticker-grid {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 12px;
            }
            .sticker-card {
              border: 1.5px solid #1a3a6b;
              border-radius: 8px;
              padding: 8px 12px;
              display: flex;
              align-items: center;
              gap: 12px;
              background: #fff;
              page-break-inside: avoid;
            }
            .header-text {
              font-size: 10px;
              font-weight: bold;
              color: #1a3a6b;
              border-bottom: 1px solid #1a3a6b;
              padding-bottom: 2px;
              margin-bottom: 4px;
              text-transform: uppercase;
            }
            .asset-name {
              font-size: 11px;
              font-weight: bold;
              line-height: 1.2;
              margin-bottom: 3px;
            }
            .asset-code {
              font-family: monospace;
              font-size: 11px;
              font-weight: bold;
              color: #b91c1c;
            }
            .asset-meta {
              font-size: 9px;
              color: #555;
            }
          </style>
        </head>
        <body>
          <div class="sticker-grid">
            ${printContent.innerHTML}
          </div>
          <script>
            window.onload = function() {
              window.print();
              window.close();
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
        <Space>
          <AppstoreOutlined style={{ color: '#1677ff' }} />
          <span>Cetak Massal Label Stiker QR ({assets.length} Aset Terpilih)</span>
        </Space>
      }
      open={open}
      onCancel={onClose}
      width={780}
      footer={[
        <Button key="close" onClick={onClose}>
          Tutup
        </Button>,
        <Button
          key="print"
          type="primary"
          icon={<PrinterOutlined />}
          onClick={handlePrint}
          style={{ background: '#1a3a6b' }}
          disabled={assets.length === 0}
        >
          Cetak {assets.length} Label
        </Button>,
      ]}
    >
      <div style={{ maxHeight: '65vh', overflowY: 'auto', padding: '12px' }}>
        <Text type="secondary" style={{ display: 'block', marginBottom: 12, fontSize: 12 }}>
          💡 Pratinjau layout kertas stiker A4 (2 kolom). Cocok untuk dicetak langsung pada kertas stiker label.
        </Text>

        <div
          ref={printAreaRef}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 12,
          }}
        >
          {assets.map((item) => (
            <div
              key={item.id}
              className="sticker-card"
              style={{
                border: '1.5px solid #1a3a6b',
                borderRadius: 8,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                background: '#fafafa',
              }}
            >
              {/* QR Code */}
              <div
                style={{
                  background: '#fff',
                  padding: 6,
                  borderRadius: 6,
                  border: '1px solid #e5e7eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <QRCode value={item.kodeBarang} size={64} />
              </div>

              {/* Asset Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  className="header-text"
                  style={{
                    fontSize: 9,
                    fontWeight: 'bold',
                    color: '#1a3a6b',
                    borderBottom: '1px solid #1a3a6b',
                    paddingBottom: 2,
                    marginBottom: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <img src="/logo-sekolah.png" alt="" style={{ width: 12, height: 12, objectFit: 'contain' }} />
                  <span>INVENTARIS SMKN 1 SIMPANG PEMATANG</span>
                </div>
                <div
                  className="asset-name"
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#111827',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.namaAset}
                </div>
                <div
                  className="asset-code"
                  style={{
                    fontFamily: 'monospace',
                    fontSize: 11,
                    fontWeight: 'bold',
                    color: '#b91c1c',
                    margin: '2px 0',
                  }}
                >
                  {item.kodeBarang}
                </div>
                <div className="asset-meta" style={{ fontSize: 10, color: '#4b5563' }}>
                  {item.kategoriNama}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};

export default BulkAssetLabelPrintModal;
