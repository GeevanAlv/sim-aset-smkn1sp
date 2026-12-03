import React, { useEffect, useRef, useState } from 'react';
import api from '../../api';
import { useAuth } from '../../contexts/AuthContext';
import { useIsMobile } from '../../hooks/useIsMobile';
import {
  Badge,
  Button,
  Card,
  Col,
  DatePicker,
  Dropdown,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Row,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  Upload,
  Image,
} from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  PrinterOutlined,
  QrcodeOutlined,
  SearchOutlined,
  ScanOutlined,
  FileTextOutlined,
  UploadOutlined,
  FileImageOutlined,
  AppstoreOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  CloseCircleOutlined,
  DollarOutlined,
  RiseOutlined,
  FallOutlined,
  ThunderboltOutlined,
  ReloadOutlined,
  MoreOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import AssetLabelPrintModal, { type AssetPrintData } from '../../components/QR/AssetLabelPrintModal';
import BulkAssetLabelPrintModal, { type BulkAssetItem } from '../../components/QR/BulkAssetLabelPrintModal';
import QRScannerModal from '../../components/QR/QRScannerModal';
import OfficialReportModal from '../../components/Report/OfficialReportModal';
import ScanNotaAiModal, { type ScanResultData } from '../../components/AI/ScanNotaAiModal';

const { Title, Text } = Typography;
const { Option } = Select;

// ─── Types ────────────────────────────────────────────────────────────────────

interface AsetTetap {
  id: number;
  kodeBarang: string;
  namaAset: string;
  kategoriId: number;
  kategoriNama: string;
  masaManfaatBulan: number;
  ruanganId: number;
  ruanganNama: string;
  penanggungJawabNama?: string;
  penanggungJawabNip?: string;
  tanggalPengadaan: string;
  harga: number;
  kondisi: 'Baik' | 'Rusak Ringan' | 'Rusak Berat';
  sumberDana: string;
  foto?: string | null;
  keterangan?: string;
}

interface KategoriOption {
  id: number;
  nama: string;
}

interface RuanganOption {
  id: number;
  nama: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const formatRupiah = (value: number): string =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);

const kondisiColor: Record<string, string> = {
  Baik: 'green',
  'Rusak Ringan': 'orange',
  'Rusak Berat': 'red',
};

// Hitung Penyusutan Garis Lurus berdasarkan masa manfaat per kategori (SAP/KIB Sekolah)
const calculateNilaiBuku = (
  hargaAwal: number,
  tglPengadaan: string,
  masaManfaatBulan = 48,
): number => {
  if (!tglPengadaan || tglPengadaan === '-' || hargaAwal <= 0) return hargaAwal;
  if (masaManfaatBulan === 0) return hargaAwal; // Tanah / aset non-susut
  const bulanBerjalan = Math.max(0, dayjs().diff(dayjs(tglPengadaan), 'month'));
  const tarifPenyusutanPerBulan = hargaAwal / masaManfaatBulan;
  const akumulasiPenyusutan = Math.min(hargaAwal, tarifPenyusutanPerBulan * bulanBerjalan);
  return Math.max(1, Math.round(hargaAwal - akumulasiPenyusutan)); // Nilai buku minimum Rp 1 (residu)
};

// ─── Component ────────────────────────────────────────────────────────────────

const AsetTetapPage: React.FC = () => {
  const { user } = useAuth();
  const isViewer = user?.role === 'VIEWER';
  const isMobile = useIsMobile(640);
  const [form] = Form.useForm();

  // ── State ──
  const [dataList, setDataList] = useState<AsetTetap[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [isPrintModalVisible, setIsPrintModalVisible] = useState<boolean>(false);
  const [selectedPrintAsset, setSelectedPrintAsset] = useState<AssetPrintData | null>(null);
  const [isScannerVisible, setIsScannerVisible] = useState<boolean>(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [editRecord, setEditRecord] = useState<AsetTetap | null>(null);
  const [kategoriList, setKategoriList] = useState<KategoriOption[]>([]);
  const [ruanganList, setRuanganList] = useState<RuanganOption[]>([]);
  const [searchText, setSearchText] = useState<string>('');
  const [filterKategori, setFilterKategori] = useState<number | undefined>(undefined);
  const [filterKondisi, setFilterKondisi] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [uploadedFotoUrl, setUploadedFotoUrl] = useState<string | null>(null);
  const [uploadingFoto, setUploadingFoto] = useState<boolean>(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [isBulkPrintModalOpen, setIsBulkPrintModalOpen] = useState<boolean>(false);
  const [isScanNotaOpen, setIsScanNotaOpen] = useState<boolean>(false);

  // ── Lifecycle ──
  useEffect(() => {
    fetchData();
    fetchMasterData();
  }, []);

  // ── Handler: Apply Scan Nota AI → Daftarkan Aset ke KIB ──
  const handleApplyScanNotaToAset = async (scanData: ScanResultData) => {
    if (!scanData.items || scanData.items.length === 0) {
      message.warning('Tidak ada item yang bisa didaftarkan dari nota ini.');
      return;
    }
    let berhasil = 0;
    let gagal = 0;
    for (const item of scanData.items) {
      try {
        const payload = {
          nama: item.namaBarang,
          kode: `KIB-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 100)}`,
          harga: item.hargaSatuan,
          kondisi: 'Baik',
          tglPengadaan: scanData.tanggal || new Date().toISOString().split('T')[0],
          sumberDana: 'BOS',
          keterangan: `Daftar dari Scan Nota ${scanData.nomorNota || ''} | ${item.spesifikasi || ''}`.trim(),
          kategoriId: kategoriList[0]?.value ?? 1,
          ruanganId: ruanganList[0]?.value ?? 1,
        };
        await api.post('/api/aset-tetap', payload);
        berhasil++;
      } catch {
        gagal++;
      }
    }
    if (berhasil > 0) {
      message.success(`✅ ${berhasil} aset berhasil didaftarkan ke Buku Induk KIB!`);
      fetchData();
    }
    if (gagal > 0) {
      message.warning(`⚠️ ${gagal} item gagal didaftarkan. Silakan isi detail ruangan & kategori secara manual.`);
    }
    setIsScanNotaOpen(false);
  };

  // ── API Functions ──

  /**
   * Fetch all aset tetap records from the server.
   */
  const fetchData = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/aset-tetap');
      const mapped: AsetTetap[] = (res.data || []).map((a: any) => ({
        id: a.id,
        kodeBarang: a.kode,
        namaAset: a.nama,
        kategoriId: a.kategoriId,
        kategoriNama: a.kategori?.nama || '-',
        masaManfaatBulan:
          a.kategori?.masaManfaatBulan !== undefined ? Number(a.kategori.masaManfaatBulan) : 48,
        ruanganId: a.ruanganId,
        ruanganNama: a.ruangan?.nama || '-',
        penanggungJawabNama: a.ruangan?.penanggungJawab?.nama || '',
        penanggungJawabNip: a.ruangan?.penanggungJawab?.nip || '',
        tanggalPengadaan: a.tglPengadaan ? dayjs(a.tglPengadaan).format('YYYY-MM-DD') : '-',
        harga: a.harga,
        kondisi: a.kondisi,
        sumberDana: 'BOS',
        foto: a.foto || null,
        keterangan: '',
      }));
      setDataList(mapped);
    } catch (error) {
      message.error('Gagal memuat data aset tetap.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Fetch master data for kategori and ruangan dropdowns.
   */
  const fetchMasterData = async (): Promise<void> => {
    try {
      const [katRes, ruanRes] = await Promise.all([
        api.get('/api/master/kategori'),
        api.get('/api/ruangan'),
      ]);
      setKategoriList(katRes.data || []);
      setRuanganList(ruanRes.data || []);
    } catch {
      message.error('Gagal memuat data master.');
    }
  };

  const getFotoUrl = (foto?: string | null): string | undefined => {
    if (!foto) return undefined;
    if (foto.startsWith('http://') || foto.startsWith('https://') || foto.startsWith('data:')) {
      return foto;
    }
    const base = api.defaults.baseURL || '';
    return `${base}${foto.startsWith('/') ? '' : '/'}${foto}`;
  };

  /**
   * Handle form submission for add / edit aset.
   */
  const handleSubmit = async (): Promise<void> => {
    try {
      const values = await form.validateFields();
      setIsSubmitting(true);

      const payload: any = {
        kode: values.kodeBarang,
        nama: values.namaAset,
        kategoriId: Number(values.kategoriId),
        ruanganId: Number(values.ruanganId),
        tglPengadaan: values.tanggalPengadaan
          ? dayjs(values.tanggalPengadaan).toISOString()
          : new Date().toISOString(),
        harga: Number(values.harga || 0),
        kondisi: values.kondisi || 'Baik',
        foto: uploadedFotoUrl,
      };

      if (editRecord) {
        await api.put(`/api/aset-tetap/${editRecord.id}`, payload);
        message.success('Data aset berhasil diperbarui.');
      } else {
        await api.post('/api/aset-tetap', payload);
        message.success('Aset baru berhasil ditambahkan.');
      }

      setIsModalVisible(false);
      form.resetFields();
      setEditRecord(null);
      setUploadedFotoUrl(null);
      fetchData();
    } catch (error: any) {
      if (error?.errorFields) return;
      message.error('Terjadi kesalahan saat menyimpan data aset.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Delete an aset by ID.
   */
  const handleDelete = async (id: number): Promise<void> => {
    try {
      await api.delete(`/api/aset-tetap/${id}`);
      message.success('Aset berhasil dihapus.');
      fetchData();
    } catch {
      message.error('Gagal menghapus aset.');
    }
  };

  /**
   * Open QR Label Print modal for standard school asset sticker.
   */
  const showPrintLabel = (record: AsetTetap): void => {
    setSelectedPrintAsset({
      kode: record.kodeBarang,
      nama: record.namaAset,
      kategori: record.kategoriNama,
      ruangan: record.ruanganNama,
      tglPengadaan: record.tanggalPengadaan,
    });
    setIsPrintModalVisible(true);
  };

  /**
   * Handle asset match from camera or barcode scanner
   */
  const handleScannedAsset = (asset: any): void => {
    setIsScannerVisible(false);
    setSearchText(asset.kode);
    message.success(`Aset "${asset.nama}" (${asset.kode}) ditemukan! Tabel telah difilter.`);
  };

  /** Open add modal */
  const openAddModal = (): void => {
    setEditRecord(null);
    setUploadedFotoUrl(null);
    form.resetFields();
    setIsModalVisible(true);
  };

  /** Open edit modal */
  const openEditModal = (record: AsetTetap): void => {
    setEditRecord(record);
    setUploadedFotoUrl(record.foto || null);
    form.setFieldsValue({
      ...record,
      tanggalPengadaan: record.tanggalPengadaan ? dayjs(record.tanggalPengadaan) : null,
    });
    setIsModalVisible(true);
  };

  // ── Filtered Data ──
  const filteredData = dataList.filter((item) => {
    const matchSearch =
      searchText === '' ||
      item.namaAset.toLowerCase().includes(searchText.toLowerCase()) ||
      item.kodeBarang.toLowerCase().includes(searchText.toLowerCase()) ||
      item.ruanganNama.toLowerCase().includes(searchText.toLowerCase());

    const matchKategori = filterKategori === undefined || item.kategoriId === filterKategori;
    const matchKondisi = filterKondisi === undefined || item.kondisi === filterKondisi;

    return matchSearch && matchKategori && matchKondisi;
  });

  // ── Table Columns ──
  const columns: ColumnsType<AsetTetap> = [
    {
      title: 'No',
      key: 'no',
      width: 55,
      align: 'center',
      render: (_: any, __: AsetTetap, index: number) => (
        <span style={{ color: '#94a3b8', fontSize: 13 }}>{index + 1}</span>
      ),
    },
    {
      title: 'Kode Barang',
      dataIndex: 'kodeBarang',
      key: 'kodeBarang',
      width: 140,
      render: (val: string) => (
        <span style={{ fontFamily: 'monospace', fontSize: 12, background: '#f1f5f9', color: '#1e293b', padding: '2px 6px', borderRadius: 4 }}>
          {val}
        </span>
      ),
    },
    {
      title: 'Foto',
      dataIndex: 'foto',
      key: 'foto',
      width: 70,
      align: 'center',
      render: (foto: string | null) =>
        foto ? (
          <Image
            src={getFotoUrl(foto)}
            alt="Foto Aset"
            width={44}
            height={44}
            style={{ borderRadius: 6, objectFit: 'cover', border: '1px solid #e2e8f0' }}
            fallback="https://placehold.co/44x44?text=No+Img"
          />
        ) : (
          <div
            style={{
              width: 44,
              height: 44,
              background: '#f8fafc',
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#cbd5e1',
              border: '1px dashed #cbd5e1',
              margin: '0 auto',
            }}
          >
            <FileImageOutlined style={{ fontSize: 16 }} />
          </div>
        ),
    },
    {
      title: 'Nama Aset',
      dataIndex: 'namaAset',
      key: 'namaAset',
      width: 220,
      render: (val: string) => (
        <Text strong style={{ color: '#1e293b', fontSize: 13, display: 'block' }}>
          {val}
        </Text>
      ),
    },
    {
      title: 'Kategori',
      dataIndex: 'kategoriNama',
      key: 'kategoriNama',
      width: 140,
      render: (val: string) => (
        <Tag color="geekblue" style={{ borderRadius: 4, margin: 0 }}>
          {val}
        </Tag>
      ),
    },
    {
      title: 'Ruangan & PJ',
      dataIndex: 'ruanganNama',
      key: 'ruanganNama',
      width: 200,
      render: (val: string, record: AsetTetap) => (
        <div>
          <div style={{ color: '#1e293b', fontWeight: 500, fontSize: 13 }}>{val}</div>
          {record.penanggungJawabNama && (
            <div style={{ color: '#64748b', fontSize: 11.5, marginTop: 2 }}>
              PJ: {record.penanggungJawabNama}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Tgl Pengadaan',
      dataIndex: 'tanggalPengadaan',
      key: 'tanggalPengadaan',
      width: 130,
      render: (val: string) => (
        <span style={{ color: '#64748b', fontSize: 13 }}>
          {dayjs(val).format('DD MMM YYYY')}
        </span>
      ),
    },
    {
      title: 'Harga Perolehan',
      dataIndex: 'harga',
      key: 'harga',
      width: 150,
      align: 'right',
      render: (val: number) => (
        <span style={{ fontWeight: 600, color: '#334155', fontSize: 13 }}>
          {formatRupiah(val)}
        </span>
      ),
    },
    {
      title: 'Nilai Buku',
      key: 'nilaiBuku',
      width: 160,
      align: 'right',
      render: (_: any, record: AsetTetap) => {
        const nb = calculateNilaiBuku(record.harga, record.tanggalPengadaan, record.masaManfaatBulan);
        const persentase = record.harga > 0 ? Math.round((nb / record.harga) * 100) : 100;
        const labelManfaat =
          record.masaManfaatBulan === 0
            ? 'Non-susut'
            : `${Math.round(record.masaManfaatBulan / 12)} thn`;
        return (
          <Tooltip title={`Masa manfaat ${labelManfaat} · Akumulasi penyusutan: ${100 - persentase}%`}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: nb <= record.harga * 0.25 ? '#dc2626' : '#059669' }}>
                {formatRupiah(nb)}
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                Sisa: {persentase}% ({labelManfaat})
              </div>
            </div>
          </Tooltip>
        );
      },
    },
    {
      title: 'Kondisi',
      dataIndex: 'kondisi',
      key: 'kondisi',
      width: 120,
      align: 'center',
      render: (val: string) => (
        <Tag color={kondisiColor[val] ?? 'default'} style={{ borderRadius: 12, padding: '1px 10px', fontWeight: 500 }}>
          {val}
        </Tag>
      ),
    },
    {
      title: 'Aksi',
      key: 'aksi',
      width: 130,
      align: 'center',
      fixed: 'right',
      render: (_: any, record: AsetTetap) => (
        <Space size={6}>
          <Tooltip title="Cetak Label QR Stiker">
            <Button
              type="text"
              size="small"
              icon={<QrcodeOutlined style={{ color: '#7c3aed', fontSize: 15 }} />}
              onClick={() => showPrintLabel(record)}
              style={{ background: '#f5f3ff', borderRadius: 6 }}
            />
          </Tooltip>
          {!isViewer && (
            <>
              <Tooltip title="Edit Aset">
                <Button
                  type="text"
                  size="small"
                  icon={<EditOutlined style={{ color: '#2563eb', fontSize: 15 }} />}
                  onClick={() => openEditModal(record)}
                  style={{ background: '#eff6ff', borderRadius: 6 }}
                />
              </Tooltip>
              <Tooltip title="Hapus Aset">
                <Popconfirm
                  title="Hapus Aset"
                  description={`Yakin ingin menghapus "${record.namaAset}"?`}
                  onConfirm={() => handleDelete(record.id)}
                  okText="Hapus"
                  cancelText="Batal"
                  okButtonProps={{ danger: true }}
                >
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined style={{ fontSize: 15 }} />}
                    style={{ background: '#fef2f2', borderRadius: 6 }}
                  />
                </Popconfirm>
              </Tooltip>
            </>
          )}
        </Space>
      ),
    },
  ];

  // ── Summary Stats ──
  const totalBaik = dataList.filter((d) => d.kondisi === 'Baik').length;
  const totalRusakRingan = dataList.filter((d) => d.kondisi === 'Rusak Ringan').length;
  const totalRusakBerat = dataList.filter((d) => d.kondisi === 'Rusak Berat').length;
  const totalNilai = dataList.reduce((acc, cur) => acc + cur.harga, 0);

  // ── Render ──
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* ── Page Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <Title level={4} style={{ margin: 0, color: '#0f172a', fontWeight: 700 }}>
            Kartu Inventaris Barang (KIB) — Aset Tetap
          </Title>
          <Text style={{ color: '#64748b', fontSize: 13 }}>
            Monitoring inventaris aset sekolah, kondisi fisik, nilai perolehan, dan nilai depresiasi buku.
          </Text>
        </div>
        <Space wrap size={8}>
          {selectedRowKeys.length > 0 && (
            <Button
              type="primary"
              icon={<QrcodeOutlined />}
              onClick={() => setIsBulkPrintModalOpen(true)}
              style={{ background: '#7c3aed', borderColor: '#7c3aed' }}
            >
              Cetak {selectedRowKeys.length} QR
            </Button>
          )}
          {!isViewer && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={openAddModal}
            >
              Tambah Aset
            </Button>
          )}
          <Button
            icon={<ScanOutlined />}
            onClick={() => setIsScannerVisible(true)}
          >
            Scan QR
          </Button>
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                {
                  key: 'laporan-kib',
                  icon: <FileTextOutlined style={{ color: '#059669' }} />,
                  label: 'Laporan Resmi KIB',
                  onClick: () => setIsReportModalOpen(true),
                },
                ...(!isViewer
                  ? [
                      {
                        key: 'scan-nota',
                        icon: <ThunderboltOutlined style={{ color: '#d97706' }} />,
                        label: 'Scan Nota Aset (AI)',
                        onClick: () => setIsScanNotaOpen(true),
                      },
                    ]
                  : []),
              ],
            }}
          >
            <Button icon={<MoreOutlined />} title="Menu Lainnya" />
          </Dropdown>
        </Space>
      </div>

      {/* ── Summary Cards ── */}
      <Row gutter={[16, 16]}>
        {/* Total Aset */}
        <Col xs={12} sm={6} lg={6}>
          <Card bodyStyle={{ padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Total Aset</span>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#0f172a', marginTop: 4 }}>
                  {dataList.length}
                </div>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AppstoreOutlined style={{ fontSize: 20, color: '#2563eb' }} />
              </div>
            </div>
          </Card>
        </Col>

        {/* Kondisi Baik */}
        <Col xs={12} sm={6} lg={6}>
          <Card bodyStyle={{ padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Kondisi Baik</span>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#059669', marginTop: 4 }}>
                  {totalBaik}
                </div>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircleOutlined style={{ fontSize: 20, color: '#059669' }} />
              </div>
            </div>
          </Card>
        </Col>

        {/* Rusak Ringan */}
        <Col xs={12} sm={6} lg={6}>
          <Card bodyStyle={{ padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Rusak Ringan</span>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#d97706', marginTop: 4 }}>
                  {totalRusakRingan}
                </div>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <WarningOutlined style={{ fontSize: 20, color: '#d97706' }} />
              </div>
            </div>
          </Card>
        </Col>

        {/* Rusak Berat */}
        <Col xs={12} sm={6} lg={6}>
          <Card bodyStyle={{ padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Rusak Berat</span>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#dc2626', marginTop: 4 }}>
                  {totalRusakBerat}
                </div>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CloseCircleOutlined style={{ fontSize: 20, color: '#dc2626' }} />
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* ── Finansial Aset: Nilai Perolehan & Nilai Buku ── */}
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card bodyStyle={{ padding: '18px 22px' }} style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 42, height: 42, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <DollarOutlined style={{ fontSize: 20, color: '#1d4ed8' }} />
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Harga Perolehan Awal</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>Total Nilai Investasi Aset</div>
                </div>
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#1e40af' }}>
                {formatRupiah(totalNilai)}
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card bodyStyle={{ padding: '18px 22px' }} style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 42, height: 42, borderRadius: 10, background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <FallOutlined style={{ fontSize: 20, color: '#059669' }} />
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Nilai Buku (Setelah Depresiasi)</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>Estimasi Nilai Saat Ini</div>
                </div>
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#065f46' }}>
                {formatRupiah(
                  dataList.reduce(
                    (acc, cur) =>
                      acc + calculateNilaiBuku(cur.harga, cur.tanggalPengadaan, cur.masaManfaatBulan),
                    0,
                  ),
                )}
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* ── Filters Bar ── */}
      <Card bodyStyle={{ padding: '16px 20px' }}>
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} md={10}>
            <Input.Search
              placeholder="Cari kode barang, nama aset, ruangan..."
              allowClear
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onSearch={(val) => setSearchText(val)}
              style={{ width: '100%' }}
            />
          </Col>
          <Col xs={12} md={6}>
            <Select
              placeholder="Semua Kategori"
              allowClear
              style={{ width: '100%' }}
              value={filterKategori}
              onChange={(val) => setFilterKategori(val)}
            >
              {kategoriList.map((k) => (
                <Option key={k.id} value={k.id}>{k.nama}</Option>
              ))}
            </Select>
          </Col>
          <Col xs={12} md={5}>
            <Select
              placeholder="Semua Kondisi"
              allowClear
              style={{ width: '100%' }}
              value={filterKondisi}
              onChange={(val) => setFilterKondisi(val)}
            >
              <Option value="Baik">Baik</Option>
              <Option value="Rusak Ringan">Rusak Ringan</Option>
              <Option value="Rusak Berat">Rusak Berat</Option>
            </Select>
          </Col>
          <Col xs={24} md={3}>
            <Button
              block
              icon={<ReloadOutlined />}
              onClick={() => {
                setSearchText('');
                setFilterKategori(undefined);
                setFilterKondisi(undefined);
              }}
              style={{ color: '#64748b' }}
            >
              Reset
            </Button>
          </Col>
        </Row>
      </Card>

      {/* ── Main Table ── */}
      <Card className="table-card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ color: '#334155', fontSize: 14 }}>
            Daftar Inventaris Aset Tetap
          </Text>
          <Tag color="blue" style={{ borderRadius: 12, margin: 0 }}>
            {filteredData.length} item ditemukan
          </Tag>
        </div>
        {isMobile ? (
          isLoading ? (
            <div style={{ padding: 16 }}>
              <Skeleton active paragraph={{ rows: 4 }} />
            </div>
          ) : filteredData.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: '#71717a' }}>
              Belum ada data aset tetap
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12 }}>
              {filteredData.map((record) => (
                <div
                  key={record.id}
                  style={{
                    border: '1px solid #e4e4e7',
                    borderRadius: 10,
                    padding: 14,
                    background: '#fff',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <Text code style={{ fontSize: 11 }}>{record.kodeBarang}</Text>
                      <div style={{ fontWeight: 600, fontSize: 14, color: '#09090b', marginTop: 4 }}>
                        {record.namaAset}
                      </div>
                      <div style={{ fontSize: 12, color: '#71717a', marginTop: 2 }}>
                        {record.ruanganNama}{record.penanggungJawabNama ? ` · PJ: ${record.penanggungJawabNama}` : ''}
                      </div>
                    </div>
                    <Tag color={kondisiColor[record.kondisi] ?? 'default'} style={{ margin: 0, flexShrink: 0 }}>
                      {record.kondisi}
                    </Tag>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 12,
                      paddingTop: 10,
                      borderTop: '1px solid #f4f4f5',
                    }}
                  >
                    <Text strong style={{ fontSize: 13, color: '#09090b' }}>
                      {formatRupiah(record.harga)}
                    </Text>
                    <Space size={6}>
                      <Button size="small" icon={<QrcodeOutlined />} onClick={() => showPrintLabel(record)}>
                        QR
                      </Button>
                      {!isViewer && (
                        <>
                          <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(record)} />
                          <Popconfirm
                            title="Hapus Aset"
                            description={`Yakin ingin menghapus "${record.namaAset}"?`}
                            onConfirm={() => handleDelete(record.id)}
                            okText="Hapus"
                            cancelText="Batal"
                            okButtonProps={{ danger: true }}
                          >
                            <Button size="small" danger icon={<DeleteOutlined />} />
                          </Popconfirm>
                        </>
                      )}
                    </Space>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <Table<AsetTetap>
            rowSelection={{
              selectedRowKeys,
              onChange: (keys) => setSelectedRowKeys(keys),
            }}
            columns={columns}
            dataSource={filteredData}
            rowKey="id"
            loading={isLoading}
            scroll={{ x: 1450 }}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total, range) =>
                `Menampilkan ${range[0]}–${range[1]} dari ${total} aset`,
            }}
            bordered={false}
          />
        )}
      </Card>

      {/* ── Add / Edit Modal ── */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <span className="text-blue-600">{editRecord ? <EditOutlined /> : <PlusOutlined />}</span>
            <span>{editRecord ? 'Edit Data Aset Tetap' : 'Tambah Aset Tetap Baru'}</span>
          </div>
        }
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          form.resetFields();
          setEditRecord(null);
        }}
        onOk={handleSubmit}
        okText={editRecord ? 'Simpan Perubahan' : 'Tambah Aset'}
        cancelText="Batal"
        confirmLoading={isSubmitting}
        width={720}
        destroyOnClose
        centered
      >
        <Form
          form={form}
          layout="vertical"
          className="mt-4"
          requiredMark="optional"
        >
          <Row gutter={16}>
            {/* Kode Barang */}
            <Col xs={24} sm={12}>
              <Form.Item
                name="kodeBarang"
                label="Kode Barang"
                tooltip="Kosongkan untuk generate otomatis (AT-YYYY-NNN)"
              >
                <Input
                  placeholder="Contoh: AT-2024-006 (auto-generate jika kosong)"
                  className="font-mono"
                />
              </Form.Item>
            </Col>

            {/* Nama Aset */}
            <Col xs={24} sm={12}>
              <Form.Item
                name="namaAset"
                label="Nama Aset"
                rules={[{ required: true, message: 'Nama aset wajib diisi.' }]}
              >
                <Input placeholder="Contoh: Laptop ASUS VivoBook 14" />
              </Form.Item>
            </Col>

            {/* Kategori */}
            <Col xs={24} sm={12}>
              <Form.Item
                name="kategoriId"
                label="Kategori"
                rules={[{ required: true, message: 'Pilih kategori aset.' }]}
              >
                <Select placeholder="Pilih kategori aset" showSearch optionFilterProp="children">
                  {kategoriList.map((k) => (
                    <Option key={k.id} value={k.id}>{k.nama}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            {/* Ruangan */}
            <Col xs={24} sm={12}>
              <Form.Item
                name="ruanganId"
                label="Ruangan / Lokasi"
                rules={[{ required: true, message: 'Pilih ruangan penempatan.' }]}
              >
                <Select placeholder="Pilih ruangan" showSearch optionFilterProp="children">
                  {ruanganList.map((r) => (
                    <Option key={r.id} value={r.id}>{r.nama}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            {/* Tanggal Pengadaan */}
            <Col xs={24} sm={12}>
              <Form.Item
                name="tanggalPengadaan"
                label="Tanggal Pengadaan"
                rules={[{ required: true, message: 'Tanggal pengadaan wajib diisi.' }]}
              >
                <DatePicker
                  className="w-full"
                  format="DD MMMM YYYY"
                  placeholder="Pilih tanggal pengadaan"
                />
              </Form.Item>
            </Col>

            {/* Harga */}
            <Col xs={24} sm={12}>
              <Form.Item
                name="harga"
                label="Harga Perolehan (Rp)"
                rules={[{ required: true, message: 'Harga aset wajib diisi.' }]}
              >
                <InputNumber
                  className="w-full"
                  min={0}
                  step={100000}
                  formatter={(val) =>
                    `Rp ${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
                  }
                  parser={(val) => {
                    const parsed = val ? val.replace(/Rp\s?|[.]/g, '').replace(',', '.') : '0';
                    return Number(parsed) as any;
                  }}
                  placeholder="0"
                />
              </Form.Item>
            </Col>

            {/* Kondisi */}
            <Col xs={24} sm={12}>
              <Form.Item
                name="kondisi"
                label="Kondisi"
                rules={[{ required: true, message: 'Pilih kondisi aset.' }]}
              >
                <Select placeholder="Pilih kondisi aset">
                  <Option value="Baik">
                    <Tag color="green">Baik</Tag>
                  </Option>
                  <Option value="Rusak Ringan">
                    <Tag color="orange">Rusak Ringan</Tag>
                  </Option>
                  <Option value="Rusak Berat">
                    <Tag color="red">Rusak Berat</Tag>
                  </Option>
                </Select>
              </Form.Item>
            </Col>

            {/* Sumber Dana */}
            <Col xs={24} sm={12}>
              <Form.Item
                name="sumberDana"
                label="Sumber Dana"
                rules={[{ required: true, message: 'Pilih sumber dana pengadaan.' }]}
              >
                <Select placeholder="Pilih sumber dana">
                  <Option value="APBN">APBN (Anggaran Pendapatan Belanja Negara)</Option>
                  <Option value="APBD">APBD (Anggaran Pendapatan Belanja Daerah)</Option>
                  <Option value="BOS">BOS (Bantuan Operasional Sekolah)</Option>
                  <Option value="Sumbangan">Sumbangan / Hibah</Option>
                </Select>
              </Form.Item>
            </Col>

            {/* Foto Aset */}
            <Col xs={24}>
              <Form.Item label="Foto Fisik Aset">
                <Space direction="vertical" style={{ width: '100%' }}>
                  <Upload
                    maxCount={1}
                    beforeUpload={async (file) => {
                      const formData = new FormData();
                      formData.append('file', file);
                      setUploadingFoto(true);
                      try {
                        const res = await api.post('/api/upload/foto', formData, {
                          headers: { 'Content-Type': 'multipart/form-data' },
                        });
                        setUploadedFotoUrl(res.data.foto);
                        message.success('Foto aset berhasil diunggah.');
                      } catch {
                        message.error('Gagal mengunggah foto.');
                      } finally {
                        setUploadingFoto(false);
                      }
                      return false;
                    }}
                    showUploadList={false}
                    accept="image/*"
                  >
                    <Button icon={<UploadOutlined />} loading={uploadingFoto}>
                      {uploadedFotoUrl ? 'Ganti Foto' : 'Pilih Foto Aset'}
                    </Button>
                  </Upload>
                  {uploadedFotoUrl && (
                    <div className="flex items-center gap-3 p-2 bg-gray-50 border rounded-lg">
                      <Image
                        src={getFotoUrl(uploadedFotoUrl)}
                        alt="Preview Foto"
                        width={60}
                        height={60}
                        className="rounded object-cover"
                      />
                      <div>
                        <Text strong className="text-xs text-green-600 block">
                          ✓ Foto terlampir
                        </Text>
                        <Button
                          type="link"
                          danger
                          size="small"
                          className="!p-0"
                          onClick={() => setUploadedFotoUrl(null)}
                        >
                          Hapus Foto
                        </Button>
                      </div>
                    </div>
                  )}
                </Space>
              </Form.Item>
            </Col>

            {/* Keterangan */}
            <Col xs={24}>
              <Form.Item name="keterangan" label="Keterangan (Opsional)">
                <Input.TextArea
                  rows={3}
                  placeholder="Catatan tambahan mengenai kondisi atau riwayat aset..."
                  maxLength={500}
                  showCount
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* ── Modal Cetak Label Aset Standar Sekolah ── */}
      <AssetLabelPrintModal
        open={isPrintModalVisible}
        onClose={() => setIsPrintModalVisible(false)}
        asset={selectedPrintAsset}
      />

      {/* ── Modal Scan QR / Barcode Langsung ── */}
      <QRScannerModal
        open={isScannerVisible}
        onClose={() => setIsScannerVisible(false)}
        onSelectAsset={handleScannedAsset}
      />

      {/* ── Modal Laporan Resmi KIB Sekolah (PDF & Excel) ── */}
      <OfficialReportModal
        open={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        data={filteredData.map((d) => ({
          kodeBarang: d.kodeBarang,
          namaAset: d.namaAset,
          kategoriNama: d.kategoriNama,
          ruanganNama: d.ruanganNama,
          tanggalPengadaan: d.tanggalPengadaan,
          harga: d.harga,
          kondisi: d.kondisi,
          sumberDana: d.sumberDana,
          keterangan: d.keterangan,
        }))}
        filterTitle={
          filterKategori || filterKondisi || searchText
            ? `Aset Terfilter (${filteredData.length} item)`
            : 'Buku Induk Seluruh Aset Sekolah'
        }
      />

      {/* ── Modal Cetak Label QR Massal ── */}
      <BulkAssetLabelPrintModal
        open={isBulkPrintModalOpen}
        onClose={() => setIsBulkPrintModalOpen(false)}
        assets={dataList
          .filter((item) => selectedRowKeys.includes(item.id))
          .map((item) => ({
            id: item.id,
            kodeBarang: item.kodeBarang,
            namaAset: item.namaAset,
            ruanganNama: item.ruanganNama,
            kategoriNama: item.kategoriNama,
          }))}
      />

      {/* ── Modal Scan Nota AI → Daftarkan Aset ke KIB ── */}
      <ScanNotaAiModal
        open={isScanNotaOpen}
        onClose={() => setIsScanNotaOpen(false)}
        onApply={handleApplyScanNotaToAset}
        targetModule="aset"
      />
    </div>
  );
};

export default AsetTetapPage;
