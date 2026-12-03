import React, { useState } from 'react';
import {
  Modal,
  Upload,
  Button,
  Typography,
  Card,
  Tag,
  Alert,
  Space,
  Row,
  Col,
  Descriptions,
  message,
  Divider,
} from 'antd';
import {
  InboxOutlined,
  ThunderboltOutlined,
  ToolOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  WarningOutlined,
  DollarOutlined,
  SafetyCertificateOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import api from '../../api';

const { Title, Text, Paragraph } = Typography;
const { Dragger } = Upload;

export interface DiagnosisData {
  gejalaKerusakan: string;
  tingkatKeparahan: 'Rusak Ringan' | 'Rusak Sedang' | 'Rusak Berat';
  komponenTerdampak: string;
  estimasiBiayaPerbaikan: number;
  rekomendasiTindakan: string;
  saranPencegahan: string;
  urgensi: 'Rendah' | 'Sedang' | 'Tinggi';
}

interface AiDiagnosisKerusakanModalProps {
  open: boolean;
  onClose: () => void;
  namaAset?: string;
  initialFotoUrl?: string | null;
  onApplyDiagnosis?: (data: DiagnosisData, file?: File) => void;
}

const formatRupiah = (val: number): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val || 0);

const AiDiagnosisKerusakanModal: React.FC<AiDiagnosisKerusakanModalProps> = ({
  open,
  onClose,
  namaAset,
  initialFotoUrl,
  onApplyDiagnosis,
}) => {
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [previewImage, setPreviewImage] = useState<string | null>(initialFotoUrl || null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [diagnosisResult, setDiagnosisResult] = useState<DiagnosisData | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  const handleUploadChange = (info: { fileList: UploadFile[] }) => {
    const list = info.fileList.slice(-1);
    setFileList(list);

    if (list.length > 0 && list[0].originFileObj) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewImage(e.target?.result as string);
      };
      reader.readAsDataURL(list[0].originFileObj);
    }
  };

  const handleAnalyze = async () => {
    if (fileList.length === 0 || !fileList[0].originFileObj) {
      message.warning('Silakan unggah foto kerusakan aset terlebih dahulu.');
      return;
    }

    setIsAnalyzing(true);
    const formData = new FormData();
    formData.append('file', fileList[0].originFileObj);
    if (namaAset) {
      formData.append('namaAset', namaAset);
    }

    try {
      const res = await api.post('/api/ai/diagnosa-kerusakan', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      });

      if (res.data?.success) {
        setDiagnosisResult(res.data.data);
        setIsDemoMode(!!res.data.isDemo);
        message.success('Foto kerusakan berhasil didiagnosis oleh AI Vision!');
      } else {
        message.error(res.data?.message || 'Gagal mendiagnosa kerusakan.');
      }
    } catch (err: any) {
      const detail = err?.code === 'ECONNABORTED'
        ? 'Waktu analisis habis (timeout). Coba gunakan foto dengan ukuran lebih kecil.'
        : (err?.response?.data?.message || 'Terjadi kesalahan saat memproses diagnosis AI.');
      message.error(detail);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApply = () => {
    if (!diagnosisResult) return;
    if (onApplyDiagnosis) {
      onApplyDiagnosis(
        diagnosisResult,
        fileList.length > 0 ? (fileList[0].originFileObj as File) : undefined,
      );
    }
    message.success('Hasil diagnosis berhasil diterapkan ke form laporan!');
    onClose();
  };

  const getKeparahanTag = (keparahan: string) => {
    if (keparahan === 'Rusak Berat') return <Tag color="error">Rusak Berat</Tag>;
    if (keparahan === 'Rusak Sedang') return <Tag color="warning">Rusak Sedang</Tag>;
    return <Tag color="processing">Rusak Ringan</Tag>;
  };

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #ea580c, #dc2626)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
            }}
          >
            <ToolOutlined style={{ fontSize: 18 }} />
          </div>
          <div>
            <span style={{ fontWeight: 700, fontSize: 16, color: '#1e293b' }}>
              AI Vision: Diagnosis Kerusakan Fisik Aset
            </span>
            <div style={{ fontSize: 12, color: '#64748b' }}>
              Analisis cerdas visual kerusakan komponen, estimasi biaya, dan rekomendasi teknisi
            </div>
          </div>
        </div>
      }
      open={open}
      onCancel={() => {
        setDiagnosisResult(null);
        setFileList([]);
        onClose();
      }}
      footer={null}
      width={780}
      centered
      destroyOnClose
    >
      <div style={{ marginTop: 12 }}>
        {!diagnosisResult ? (
          <div>
            {namaAset && (
              <div
                style={{
                  background: '#f8fafc',
                  padding: '8px 12px',
                  borderRadius: 6,
                  border: '1px solid #e2e8f0',
                  marginBottom: 14,
                  fontSize: 13,
                }}
              >
                <Text type="secondary">Target Aset: </Text>
                <Text strong style={{ color: '#1e293b' }}>
                  {namaAset}
                </Text>
              </div>
            )}

            <Dragger
              fileList={fileList}
              onChange={handleUploadChange}
              beforeUpload={() => false}
              maxCount={1}
              accept="image/*"
              style={{
                padding: '24px 20px',
                background: '#fafaf9',
                border: '2px dashed #cbd5e1',
                borderRadius: 12,
              }}
            >
              <p className="ant-upload-drag-icon">
                <InboxOutlined style={{ color: '#ea580c', fontSize: 44 }} />
              </p>
              <p style={{ fontSize: 14, fontWeight: 600, color: '#1e293b', margin: '6px 0 2px 0' }}>
                Unggah Foto Fisik Kerusakan Aset
              </p>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>
                Foto bagian yang rusak (komputer mati/blue screen, proyektor redup, mesin aus, dll.)
              </p>
            </Dragger>

            {previewImage && (
              <div style={{ marginTop: 14, textAlign: 'center' }}>
                <img
                  src={previewImage}
                  alt="Foto Kerusakan"
                  style={{
                    maxHeight: 200,
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    objectFit: 'contain',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                  }}
                />
              </div>
            )}

            <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button onClick={onClose} style={{ borderRadius: 8 }}>
                Batal
              </Button>
              <Button
                type="primary"
                icon={<ThunderboltOutlined />}
                loading={isAnalyzing}
                onClick={handleAnalyze}
                style={{
                  background: 'linear-gradient(135deg, #ea580c, #dc2626)',
                  borderColor: '#ea580c',
                  borderRadius: 8,
                  fontWeight: 600,
                  height: 38,
                  padding: '0 20px',
                  boxShadow: '0 2px 6px rgba(234, 88, 12, 0.3)',
                }}
              >
                {isAnalyzing ? 'AI Vision Sedang Mendiagnosis...' : 'Mulai Diagnosis AI'}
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
                style={{ marginBottom: 14, borderRadius: 8 }}
                message="Mode Demonstrasi AI Vision"
                description="Simulasi cerdas kerusakan aktif. Masukkan GEMINI_API_KEY di backend/.env untuk memproses foto kerusakan fisik Anda secara langsung."
              />
            )}

            <Row gutter={[16, 16]}>
              {previewImage && (
                <Col xs={24} sm={8}>
                  <Card size="small" bodyStyle={{ padding: 8, textAlign: 'center' }}>
                    <img
                      src={previewImage}
                      alt="Foto Teranalisis"
                      style={{
                        width: '100%',
                        maxHeight: 220,
                        objectFit: 'cover',
                        borderRadius: 6,
                      }}
                    />
                    <div style={{ marginTop: 6, fontSize: 11, color: '#64748b' }}>
                      Foto Fisik Teranalisis
                    </div>
                  </Card>
                </Col>
              )}

              <Col xs={24} sm={previewImage ? 16 : 24}>
                <Descriptions
                  bordered
                  size="small"
                  column={1}
                  labelStyle={{ width: 140, fontWeight: 600, background: '#f8fafc' }}
                >
                  <Descriptions.Item label="Tingkat Keparahan">
                    {getKeparahanTag(diagnosisResult.tingkatKeparahan)}
                    <Tag color="cyan" style={{ marginLeft: 6 }}>
                      Urgensi: {diagnosisResult.urgensi}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Gejala Kerusakan">
                    <Text style={{ fontSize: 13, color: '#1e293b' }}>
                      {diagnosisResult.gejalaKerusakan}
                    </Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="Komponen Terdampak">
                    <Text strong style={{ color: '#b45309' }}>
                      {diagnosisResult.komponenTerdampak}
                    </Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="Estimasi Biaya">
                    <Text strong style={{ color: '#059669', fontSize: 14 }}>
                      {formatRupiah(diagnosisResult.estimasiBiayaPerbaikan)}
                    </Text>
                  </Descriptions.Item>
                </Descriptions>
              </Col>
            </Row>

            {/* Rekomendasi & Pencegahan */}
            <Card
              size="small"
              style={{
                marginTop: 14,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
              }}
            >
              <div style={{ marginBottom: 10 }}>
                <Text strong style={{ color: '#1e293b', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ToolOutlined style={{ color: '#ea580c' }} /> Rekomendasi Tindakan Teknisi:
                </Text>
                <Paragraph style={{ margin: '4px 0 0 0', fontSize: 12, color: '#475569', whiteSpace: 'pre-line' }}>
                  {diagnosisResult.rekomendasiTindakan}
                </Paragraph>
              </div>
              <Divider style={{ margin: '8px 0' }} />
              <div>
                <Text strong style={{ color: '#1e293b', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <SafetyCertificateOutlined style={{ color: '#059669' }} /> Saran Pencegahan Preventif:
                </Text>
                <Paragraph style={{ margin: '4px 0 0 0', fontSize: 12, color: '#475569' }}>
                  {diagnosisResult.saranPencegahan}
                </Paragraph>
              </div>
            </Card>

            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button
                onClick={() => {
                  setDiagnosisResult(null);
                  setFileList([]);
                }}
                style={{ borderRadius: 8 }}
              >
                Diagnosa Ulang
              </Button>
              <Button
                type="primary"
                icon={<CheckCircleOutlined />}
                onClick={handleApply}
                style={{
                  background: '#1a3a6b',
                  borderColor: '#1a3a6b',
                  borderRadius: 8,
                  fontWeight: 600,
                }}
              >
                Terapkan ke Laporan Kerusakan
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default AiDiagnosisKerusakanModal;
