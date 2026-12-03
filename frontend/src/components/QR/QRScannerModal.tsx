import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeScanner } from 'html5-qrcode';
import {
  Modal,
  Input,
  Button,
  Card,
  Descriptions,
  Tag,
  Typography,
  Alert,
  Space,
  Tabs,
  Upload,
  message,
} from 'antd';
import {
  ScanOutlined,
  SearchOutlined,
  CheckCircleOutlined,
  ReloadOutlined,
  CameraOutlined,
  PictureOutlined,
  InboxOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import api from '../../api';
import dayjs from 'dayjs';

const { Text } = Typography;
const { Dragger } = Upload;

interface AssetDetail {
  id: number;
  kode: string;
  nama: string;
  kategori?: { nama: string };
  ruangan?: { nama: string; kode: string };
  tglPengadaan: string;
  harga: number;
  kondisi: string;
  qrCode?: string;
}

interface QRScannerModalProps {
  open: boolean;
  onClose: () => void;
  onSelectAsset?: (asset: AssetDetail) => void;
}

const QRScannerModal: React.FC<QRScannerModalProps> = ({ open, onClose, onSelectAsset }) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'file'>('camera');
  const [manualCode, setManualCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [scannedAsset, setScannedAsset] = useState<AssetDetail | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);

  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  const fetchAssetByCode = async (code: string) => {
    if (!code.trim()) return;
    setLoading(true);
    setScanError(null);
    try {
      const cleanCode = code.trim();
      const res = await api.get(`/api/aset-tetap/kode/${encodeURIComponent(cleanCode)}`);
      setScannedAsset(res.data);
      message.success(`Aset "${res.data.nama}" berhasil ditemukan!`);
    } catch (err: any) {
      setScannedAsset(null);
      const msg = err.response?.data?.message || `Aset dengan kode "${code}" tidak ditemukan di database.`;
      setScanError(msg);
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // ── Camera Scanner Lifecycle ──
  useEffect(() => {
    if (open && activeTab === 'camera') {
      setScanError(null);
      const timer = setTimeout(() => {
        try {
          const scanner = new Html5QrcodeScanner(
            'qr-reader-container',
            {
              fps: 10,
              qrbox: { width: 250, height: 250 },
              aspectRatio: 1.0,
              showTorchButtonIfSupported: true,
            },
            false
          );

          scanner.render(
            (decodedText) => {
              fetchAssetByCode(decodedText);
            },
            () => {
              // Abaikan frame scan error berkala
            }
          );

          scannerRef.current = scanner;
        } catch (e) {
          console.error('Inisialisasi kamera gagal:', e);
        }
      }, 300);

      return () => {
        clearTimeout(timer);
        if (scannerRef.current) {
          try {
            scannerRef.current.clear();
          } catch (e) {
            console.error('Error saat clear scanner:', e);
          }
          scannerRef.current = null;
        }
      };
    } else {
      if (scannerRef.current) {
        try {
          scannerRef.current.clear();
        } catch (e) {
          console.error('Error saat clear scanner:', e);
        }
        scannerRef.current = null;
      }
    }
  }, [open, activeTab]);

  // ── File Photo Scan Handler ──
  const handlePhotoScan = async (file: File) => {
    setSelectedFileName(file.name);
    setLoading(true);
    setScanError(null);
    try {
      const html5QrCode = new Html5Qrcode('qr-file-processor');
      const decodedText = await html5QrCode.scanFile(file, false);
      html5QrCode.clear();
      await fetchAssetByCode(decodedText);
    } catch (err) {
      setScanError('Tidak dapat mendeteksi QR Code dari gambar yang dipilih. Pastikan foto fokus dan stiker QR terlihat jelas.');
      message.error('Gagal memindai foto QR Code.');
    } finally {
      setLoading(false);
    }
    return false; // Mencegah upload form submission bawaan AntD
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(val || 0);
  };

  const kondisiTagColor = (kondisi?: string) => {
    if (kondisi === 'Baik') return 'green';
    if (kondisi === 'Rusak Ringan') return 'orange';
    return 'red';
  };

  return (
    <Modal
      title={
        <div className="flex items-center gap-2 text-primary font-bold">
          <ScanOutlined className="text-xl text-blue-600" />
          <span>Scanner QR Code & Barcode Inventaris</span>
        </div>
      }
      open={open}
      onCancel={() => {
        onClose();
        setScannedAsset(null);
        setScanError(null);
        setSelectedFileName(null);
      }}
      width={720}
      footer={[
        <Button
          key="close"
          onClick={() => {
            onClose();
            setScannedAsset(null);
            setScanError(null);
            setSelectedFileName(null);
          }}
        >
          Tutup
        </Button>,
        scannedAsset && onSelectAsset && (
          <Button
            key="select"
            type="primary"
            icon={<CheckCircleOutlined />}
            onClick={() => {
              onSelectAsset(scannedAsset);
              onClose();
            }}
          >
            Pilih Aset Ini
          </Button>
        ),
      ]}
      centered
      destroyOnClose
    >
      <div className="py-2">
        {/* Input Manual / Barcode Scanner Fisik */}
        <div className="mb-4 bg-gray-50 p-3 rounded-lg border border-gray-200">
          <Text strong className="text-xs text-gray-600 block mb-1">
            INPUT MANUAL ATAU SCANNER USB (OPSIONAL):
          </Text>
          <Space.Compact style={{ width: '100%' }}>
            <Input
              placeholder="Ketik kode register barang, misal: AST-2026-001 atau PC-001"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              onPressEnter={() => fetchAssetByCode(manualCode)}
              allowClear
              prefix={<SearchOutlined className="text-gray-400" />}
            />
            <Button
              type="primary"
              loading={loading}
              onClick={() => fetchAssetByCode(manualCode)}
            >
              Cari Aset
            </Button>
          </Space.Compact>
        </div>

        {/* Tab Pilihan Metode Scan: Kamera vs Foto */}
        <Tabs
          activeKey={activeTab}
          onChange={(key) => {
            setActiveTab(key as 'camera' | 'file');
            setScanError(null);
          }}
          items={[
            {
              key: 'camera',
              label: (
                <span className="flex items-center gap-1 font-medium">
                  <CameraOutlined /> Kamera Langsung (Webcam/HP)
                </span>
              ),
              children: (
                <div>
                  <Alert
                    type="info"
                    showIcon
                    icon={<InfoCircleOutlined />}
                    className="mb-3 text-xs"
                    message="Akses Kamera"
                    description={
                      <div>
                        Jika video belum muncul, klik tombol <strong>"Request Camera Permissions"</strong> di dalam kotak pemindai atau klik ikon setelan/gembok di URL bar browser lalu pilih <strong>"Allow/Izinkan Kamera"</strong>.
                      </div>
                    }
                  />
                  {/* Kotak Scanner Kamera */}
                  <div className="relative mb-3 bg-black rounded-xl overflow-hidden border-2 border-dashed border-gray-300">
                    <div id="qr-reader-container" className="w-full min-h-[280px]" />
                  </div>
                </div>
              ),
            },
            {
              key: 'file',
              label: (
                <span className="flex items-center gap-1 font-medium">
                  <PictureOutlined /> Pilih Foto / Gambar QR
                </span>
              ),
              children: (
                <div className="mb-3">
                  <Alert
                    type="success"
                    showIcon
                    className="mb-3 text-xs"
                    message="Scan dari Foto Galeri / Komputer"
                    description="Anda dapat memotret label stiker aset terlebih dahulu dengan kamera HP, lalu mengunggah fotonya ke sini untuk dipindai secara otomatis."
                  />
                  <Dragger
                    accept="image/*"
                    showUploadList={false}
                    beforeUpload={handlePhotoScan}
                    className="p-4 bg-gray-50 border-2 border-dashed border-blue-300 rounded-xl hover:border-blue-500"
                  >
                    <p className="ant-upload-drag-icon text-blue-500 text-4xl mb-2">
                      <InboxOutlined />
                    </p>
                    <p className="ant-upload-text font-semibold text-gray-700">
                      Klik atau seret file foto stiker QR ke area ini
                    </p>
                    <p className="ant-upload-hint text-xs text-gray-500">
                      Mendukung format JPG, PNG, JPEG, WebP. {selectedFileName && `(File terpilih: ${selectedFileName})`}
                    </p>
                  </Dragger>
                </div>
              ),
            },
          ]}
        />

        {/* Hidden element untuk engine pemindai file gambar */}
        <div id="qr-file-processor" style={{ display: 'none' }} />

        {/* Feedback Error jika tidak ketemu */}
        {scanError && (
          <Alert
            message="Data Tidak Ditemukan"
            description={scanError}
            type="error"
            showIcon
            className="mb-4 rounded-lg"
          />
        )}

        {/* Hasil Informasi Aset Terpindai */}
        {scannedAsset && (
          <Card
            className="border-2 border-green-400 bg-green-50/30 rounded-xl shadow-sm mt-3"
            title={
              <div className="flex items-center justify-between">
                <span className="text-green-700 font-bold flex items-center gap-2">
                  <CheckCircleOutlined /> Aset Terverifikasi
                </span>
                <Tag color={kondisiTagColor(scannedAsset.kondisi)}>
                  {scannedAsset.kondisi}
                </Tag>
              </div>
            }
          >
            <Descriptions size="small" column={{ xs: 1, sm: 2 }} bordered>
              <Descriptions.Item label="Kode Register">
                <span className="font-mono font-bold text-blue-700">
                  {scannedAsset.kode}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Nama Aset">
                <span className="font-semibold">{scannedAsset.nama}</span>
              </Descriptions.Item>
              <Descriptions.Item label="Kategori">
                {scannedAsset.kategori?.nama || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Lokasi Ruangan">
                <span className="text-purple-700 font-medium">
                  {scannedAsset.ruangan?.nama || '-'}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Tgl Pengadaan">
                {scannedAsset.tglPengadaan
                  ? dayjs(scannedAsset.tglPengadaan).format('DD MMMM YYYY')
                  : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Nilai Perolehan">
                <span className="font-semibold text-gray-800">
                  {formatRupiah(scannedAsset.harga)}
                </span>
              </Descriptions.Item>
            </Descriptions>

            <div className="mt-3 flex justify-end gap-2">
              <Button
                size="small"
                icon={<ReloadOutlined />}
                onClick={() => {
                  setScannedAsset(null);
                  setSelectedFileName(null);
                }}
              >
                Scan Ulang
              </Button>
            </div>
          </Card>
        )}
      </div>
    </Modal>
  );
};

export default QRScannerModal;
