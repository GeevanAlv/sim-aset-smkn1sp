import React, { useState } from 'react';
import {
  Modal,
  Upload,
  Button,
  Table,
  Typography,
  Space,
  Tag,
  Alert,
  message,
  Card,
  Input,
  InputNumber,
  Row,
  Col,
  Divider,
} from 'antd';
import {
  InboxOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  FileTextOutlined,
  ShoppingOutlined,
  DeleteOutlined,
  PlusOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import api from '../../api';

const { Title, Text } = Typography;
const { Dragger } = Upload;

export interface ExtractedItem {
  key: string;
  namaBarang: string;
  qty: number;
  satuan: string;
  hargaSatuan: number;
  totalHarga: number;
  spesifikasi?: string;
}

export interface ScanResultData {
  namaToko: string;
  tanggal: string;
  nomorNota: string;
  items: ExtractedItem[];
  totalNota: number;
  catatan?: string;
}

interface ScanNotaAiModalProps {
  open: boolean;
  onClose: () => void;
  targetModule: 'PENGADAAN' | 'BHP' | 'ASET' | 'aset';
  onApply: (data: ScanResultData) => void;
}

const formatRupiah = (val: number): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val || 0);

const ScanNotaAiModal: React.FC<ScanNotaAiModalProps> = ({
  open,
  onClose,
  targetModule,
  onApply,
}) => {
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [scanResult, setScanResult] = useState<ScanResultData | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  const handleUploadChange = (info: { fileList: UploadFile[] }) => {
    const list = info.fileList.slice(-1); // ambil file terakhir
    setFileList(list);

    if (list.length > 0 && list[0].originFileObj) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewImage(e.target?.result as string);
      };
      reader.readAsDataURL(list[0].originFileObj);
    } else {
      setPreviewImage(null);
    }
  };

  const handleProcessAi = async () => {
    setIsProcessing(true);
    const formData = new FormData();

    if (fileList.length > 0 && fileList[0].originFileObj) {
      formData.append('file', fileList[0].originFileObj);
    }

    try {
      const res = await api.post('/api/ai/scan-nota', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data?.success) {
        const raw = res.data.data;
        const mappedItems: ExtractedItem[] = (raw.items || []).map(
          (it: any, idx: number) => ({
            key: `item-${idx}-${Date.now()}`,
            namaBarang: it.namaBarang || 'Barang Tanpa Nama',
            qty: Number(it.qty) || 1,
            satuan: it.satuan || 'Unit',
            hargaSatuan: Number(it.hargaSatuan) || 0,
            totalHarga: Number(it.totalHarga) || Number(it.qty || 1) * Number(it.hargaSatuan || 0),
            spesifikasi: it.spesifikasi || '',
          }),
        );

        setScanResult({
          namaToko: raw.namaToko || 'Toko Rekanan',
          tanggal: raw.tanggal || new Date().toISOString().split('T')[0],
          nomorNota: raw.nomorNota || `NOTA-${Date.now().toString().slice(-4)}`,
          items: mappedItems,
          totalNota: raw.totalNota || mappedItems.reduce((acc, c) => acc + c.totalHarga, 0),
          catatan: raw.catatan || '',
        });
        setIsDemoMode(!!res.data.isDemo);

        message.success('Nota berhasil dipindai oleh AI!');
      } else {
        message.error(res.data?.message || 'Gagal memindai nota.');
      }
    } catch (err: any) {
      message.error('Terjadi kesalahan saat memproses nota dengan AI.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateItem = (key: string, field: keyof ExtractedItem, value: any) => {
    if (!scanResult) return;
    const updated = scanResult.items.map((it) => {
      if (it.key === key) {
        const newItem = { ...it, [field]: value };
        if (field === 'qty' || field === 'hargaSatuan') {
          newItem.totalHarga = Number(newItem.qty) * Number(newItem.hargaSatuan);
        }
        return newItem;
      }
      return it;
    });

    const newTotal = updated.reduce((acc, c) => acc + c.totalHarga, 0);
    setScanResult({ ...scanResult, items: updated, totalNota: newTotal });
  };

  const handleDeleteItem = (key: string) => {
    if (!scanResult) return;
    const updated = scanResult.items.filter((it) => it.key !== key);
    const newTotal = updated.reduce((acc, c) => acc + c.totalHarga, 0);
    setScanResult({ ...scanResult, items: updated, totalNota: newTotal });
  };

  const handleAddItem = () => {
    if (!scanResult) return;
    const newItem: ExtractedItem = {
      key: `item-new-${Date.now()}`,
      namaBarang: 'Barang Baru',
      qty: 1,
      satuan: 'Unit',
      hargaSatuan: 0,
      totalHarga: 0,
      spesifikasi: '',
    };
    setScanResult({
      ...scanResult,
      items: [...scanResult.items, newItem],
    });
  };

  const handleApplyToForm = () => {
    if (!scanResult || scanResult.items.length === 0) {
      message.warning('Tidak ada item yang dapat diterapkan.');
      return;
    }
    onApply(scanResult);
    message.success(
      targetModule === 'PENGADAAN'
        ? 'Data nota berhasil diterapkan ke form Usulan Pengadaan!'
        : 'Data nota berhasil diterapkan ke transaksi Stok Masuk BHP!',
    );
    handleResetModal();
    onClose();
  };

  const handleResetModal = () => {
    setFileList([]);
    setPreviewImage(null);
    setScanResult(null);
    setIsDemoMode(false);
  };

  const columns = [
    {
      title: 'Nama Barang',
      dataIndex: 'namaBarang',
      key: 'namaBarang',
      render: (text: string, record: ExtractedItem) => (
        <Input
          value={text}
          onChange={(e) => handleUpdateItem(record.key, 'namaBarang', e.target.value)}
          placeholder="Nama barang..."
          style={{ borderRadius: 6 }}
        />
      ),
    },
    {
      title: 'Qty',
      dataIndex: 'qty',
      key: 'qty',
      width: 90,
      render: (val: number, record: ExtractedItem) => (
        <InputNumber
          min={1}
          value={val}
          onChange={(v) => handleUpdateItem(record.key, 'qty', v || 1)}
          style={{ width: '100%', borderRadius: 6 }}
        />
      ),
    },
    {
      title: 'Satuan',
      dataIndex: 'satuan',
      key: 'satuan',
      width: 100,
      render: (val: string, record: ExtractedItem) => (
        <Input
          value={val}
          onChange={(e) => handleUpdateItem(record.key, 'satuan', e.target.value)}
          placeholder="Pcs/Dus"
          style={{ borderRadius: 6 }}
        />
      ),
    },
    {
      title: 'Harga Satuan',
      dataIndex: 'hargaSatuan',
      key: 'hargaSatuan',
      width: 150,
      render: (val: number, record: ExtractedItem) => (
        <InputNumber
          min={0}
          value={val}
          formatter={(v) => `Rp ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
          parser={(v) => Number(v?.replace(/Rp\s?|(\.*)/g, '') || 0)}
          onChange={(v) => handleUpdateItem(record.key, 'hargaSatuan', v || 0)}
          style={{ width: '100%', borderRadius: 6 }}
        />
      ),
    },
    {
      title: 'Subtotal',
      dataIndex: 'totalHarga',
      key: 'totalHarga',
      width: 140,
      align: 'right' as const,
      render: (val: number) => (
        <Text strong style={{ color: '#059669', fontSize: 13 }}>
          {formatRupiah(val)}
        </Text>
      ),
    },
    {
      title: '',
      key: 'action',
      width: 50,
      align: 'center' as const,
      render: (_: any, record: ExtractedItem) => (
        <Button
          type="text"
          danger
          icon={<DeleteOutlined />}
          onClick={() => handleDeleteItem(record.key)}
        />
      ),
    },
  ];

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
            }}
          >
            <ThunderboltOutlined style={{ fontSize: 16 }} />
          </div>
          <div>
            <span style={{ fontWeight: 700, fontSize: 16, color: '#1e293b' }}>
              Smart AI Scan Nota &amp; Faktur Belanja
            </span>
            <div style={{ fontSize: 12, color: '#64748b', fontWeight: 400 }}>
              Ekstrak otomatis daftar barang, jumlah, dan nominal harga dari nota fisik sekolah
            </div>
          </div>
        </div>
      }
      open={open}
      onCancel={() => {
        handleResetModal();
        onClose();
      }}
      footer={null}
      width={900}
      centered
      destroyOnClose
    >
      <div style={{ marginTop: 12 }}>
        {!scanResult ? (
          <div>
            <Dragger
              fileList={fileList}
              onChange={handleUploadChange}
              beforeUpload={() => false}
              maxCount={1}
              accept="image/*"
              style={{
                padding: '30px 20px',
                background: '#f8fafc',
                border: '2px dashed #cbd5e1',
                borderRadius: 12,
              }}
            >
              <p className="ant-upload-drag-icon">
                <InboxOutlined style={{ color: '#7c3aed', fontSize: 48 }} />
              </p>
              <p style={{ fontSize: 15, fontWeight: 600, color: '#1e293b', margin: '8px 0 4px 0' }}>
                Klik atau Seret Foto Nota / Kwitansi Belanja ke Sini
              </p>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>
                Mendukung foto nota toko komputer, faktur toko bangunan, kuitansi ATK, struk kasir, dll. (JPG, PNG, WebP)
              </p>
            </Dragger>

            {previewImage && (
              <div style={{ marginTop: 16, textAlign: 'center' }}>
                <img
                  src={previewImage}
                  alt="Pratinjau Nota"
                  style={{
                    maxHeight: 220,
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    objectFit: 'contain',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  }}
                />
              </div>
            )}

            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <Button onClick={onClose} style={{ borderRadius: 8 }}>
                Batal
              </Button>
              <Button
                type="primary"
                icon={<ThunderboltOutlined />}
                loading={isProcessing}
                onClick={handleProcessAi}
                style={{
                  background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
                  borderColor: '#7c3aed',
                  borderRadius: 8,
                  height: 38,
                  padding: '0 20px',
                  fontWeight: 600,
                  boxShadow: '0 2px 8px rgba(124, 58, 237, 0.3)',
                }}
              >
                {isProcessing ? 'AI Sedang Menganalisis Nota...' : 'Pindai Nota dengan AI'}
              </Button>
            </div>
          </div>
        ) : (
          <div>
            {isDemoMode && (
              <Alert
                type="info"
                showIcon
                icon={<InfoCircleOutlined />}
                style={{ marginBottom: 16, borderRadius: 8 }}
                message="Mode Demonstrasi AI Aktif"
                description="Nota berhasil disimulasikan. Untuk menganalisis foto fisik toko Anda secara langsung menggunakan Gemini AI, masukkan GEMINI_API_KEY di file backend/.env."
              />
            )}

            {/* Info Toko & Nota */}
            <Card
              size="small"
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                marginBottom: 16,
              }}
            >
              <Row gutter={[16, 12]}>
                <Col xs={24} sm={10}>
                  <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>
                    Nama Toko / Penyedia:
                  </Text>
                  <Input
                    value={scanResult.namaToko}
                    onChange={(e) =>
                      setScanResult({ ...scanResult, namaToko: e.target.value })
                    }
                    style={{ fontWeight: 600, borderRadius: 6, marginTop: 2 }}
                  />
                </Col>
                <Col xs={12} sm={7}>
                  <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>
                    Nomor Nota / Faktur:
                  </Text>
                  <Input
                    value={scanResult.nomorNota}
                    onChange={(e) =>
                      setScanResult({ ...scanResult, nomorNota: e.target.value })
                    }
                    style={{ borderRadius: 6, marginTop: 2 }}
                  />
                </Col>
                <Col xs={12} sm={7}>
                  <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>
                    Tanggal Transaksi:
                  </Text>
                  <Input
                    type="date"
                    value={scanResult.tanggal}
                    onChange={(e) =>
                      setScanResult({ ...scanResult, tanggal: e.target.value })
                    }
                    style={{ borderRadius: 6, marginTop: 2 }}
                  />
                </Col>
              </Row>
            </Card>

            {/* Tabel Item Terdeteksi */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Text strong style={{ fontSize: 14, color: '#1e293b' }}>
                  Daftar Barang Terbaca ({scanResult.items.length} item)
                </Text>
                <Tag color="purple">Hasil Ekstraksi AI</Tag>
              </div>
              <Button
                size="small"
                icon={<PlusOutlined />}
                onClick={handleAddItem}
                style={{ borderRadius: 6 }}
              >
                Tambah Baris
              </Button>
            </div>

            <Table<ExtractedItem>
              columns={columns}
              dataSource={scanResult.items}
              pagination={false}
              size="small"
              bordered
              style={{ borderRadius: 8, overflow: 'hidden' }}
            />

            {/* Total Nota & Aksi Terapkan */}
            <div
              style={{
                marginTop: 16,
                padding: '12px 16px',
                background: '#f1f5f9',
                borderRadius: 8,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <span style={{ fontSize: 12, color: '#64748b' }}>Total Nilai Pembelian:</span>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
                  {formatRupiah(scanResult.totalNota)}
                </div>
              </div>
              <Space>
                <Button onClick={handleResetModal} style={{ borderRadius: 8 }}>
                  Pindai Ulang
                </Button>
                <Button
                  type="primary"
                  icon={targetModule === 'PENGADAAN' ? <ShoppingOutlined /> : <CheckCircleOutlined />}
                  onClick={handleApplyToForm}
                  style={{
                    background: '#1a3a6b',
                    borderColor: '#1a3a6b',
                    borderRadius: 8,
                    height: 38,
                    fontWeight: 600,
                  }}
                >
                  {targetModule === 'PENGADAAN'
                    ? 'Terapkan ke Usulan Pengadaan'
                    : 'Terapkan ke Stok Masuk BHP'}
                </Button>
              </Space>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ScanNotaAiModal;
