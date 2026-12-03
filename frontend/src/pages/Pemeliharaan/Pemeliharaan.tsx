import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api';
import { useAuth } from '../../contexts/AuthContext';
import { useIsMobile } from '../../hooks/useIsMobile';
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  DatePicker,
  Tag,
  Space,
  Row,
  Col,
  Card,
  Typography,
  Tooltip,
  Divider,
  message,
  Badge,
  Popconfirm,
  Breadcrumb,
  Upload,
  Image,
  Skeleton,
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  ReloadOutlined,
  EditOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  ClockCircleOutlined,
  ToolOutlined,
  FileTextOutlined,
  FilterOutlined,
  HomeOutlined,
  AlertOutlined,
  DollarOutlined,
  UserOutlined,
  CalendarOutlined,
  TagsOutlined,
  ScanOutlined,
  UploadOutlined,
  FileImageOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { Dayjs } from 'dayjs';
import QRScannerModal from '../../components/QR/QRScannerModal';
import AiDiagnosisKerusakanModal, { type DiagnosisData } from '../../components/AI/AiDiagnosisKerusakanModal';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;
const { RangePicker } = DatePicker;

// ─────────────────────────────────────────────
//  Types
// ─────────────────────────────────────────────
type StatusTiket = 'Open' | 'Proses' | 'Selesai';
type Prioritas = 'Tinggi' | 'Sedang' | 'Rendah';

interface AsetOption {
  kodeAset: string;
  namaAset: string;
}

interface Tiket {
  id: number;
  kodeTiket: string;
  kodeAset: string;
  namaAset: string;
  pelapor: string;
  tanggalLapor: string;
  deskripsiKerusakan: string;
  estimasiBiaya: number;
  biayaAktual: number | null;
  status: StatusTiket;
  prioritas: Prioritas;
  catatanTeknisi?: string;
  tanggalSelesai?: string;
  fotoKerusakan?: string | null;
  fotoPerbaikan?: string | null;
}

// ─────────────────────────────────────────────
//  Dummy seed data (replace with API calls)
// ─────────────────────────────────────────────
const DUMMY_TIKET: Tiket[] = [
  {
    id: 1,
    kodeTiket: 'TKT-2024-001',
    kodeAset: 'AST-001',
    namaAset: 'Laptop Dell Inspiron 14',
    pelapor: 'Budi Santoso',
    tanggalLapor: '2024-05-01',
    deskripsiKerusakan: 'Layar bergaris dan kadang mati mendadak.',
    estimasiBiaya: 500000,
    biayaAktual: 450000,
    status: 'Selesai',
    prioritas: 'Tinggi',
    catatanTeknisi: 'Kabel fleksibel diganti.',
    tanggalSelesai: '2024-05-10',
  },
  {
    id: 2,
    kodeTiket: 'TKT-2024-002',
    kodeAset: 'AST-005',
    namaAset: 'Proyektor Epson EB-X41',
    pelapor: 'Siti Rahma',
    tanggalLapor: '2024-05-15',
    deskripsiKerusakan: 'Gambar buram dan lampu sering berkedip.',
    estimasiBiaya: 300000,
    biayaAktual: null,
    status: 'Proses',
    prioritas: 'Sedang',
    catatanTeknisi: 'Menunggu spare part.',
  },
  {
    id: 3,
    kodeTiket: 'TKT-2024-003',
    kodeAset: 'AST-012',
    namaAset: 'AC Split Daikin 1 PK',
    pelapor: 'Ahmad Fauzi',
    tanggalLapor: '2024-06-01',
    deskripsiKerusakan: 'AC tidak dingin, freon kemungkinan habis.',
    estimasiBiaya: 200000,
    biayaAktual: null,
    status: 'Open',
    prioritas: 'Rendah',
  },
  {
    id: 4,
    kodeTiket: 'TKT-2024-004',
    kodeAset: 'AST-008',
    namaAset: 'Printer Canon iP2770',
    pelapor: 'Dewi Lestari',
    tanggalLapor: '2024-06-05',
    deskripsiKerusakan: 'Kertas sering macet dan hasil cetak bergaris.',
    estimasiBiaya: 150000,
    biayaAktual: null,
    status: 'Open',
    prioritas: 'Tinggi',
  },
  {
    id: 5,
    kodeTiket: 'TKT-2024-005',
    kodeAset: 'AST-003',
    namaAset: 'Desktop PC Asus',
    pelapor: 'Rudi Hartono',
    tanggalLapor: '2024-06-10',
    deskripsiKerusakan: 'Komputer tidak bisa booting, layar hitam.',
    estimasiBiaya: 700000,
    biayaAktual: null,
    status: 'Proses',
    prioritas: 'Tinggi',
    catatanTeknisi: 'Dicek HDD dan RAM.',
  },
];

const DUMMY_ASET: AsetOption[] = [
  { kodeAset: 'AST-001', namaAset: 'Laptop Dell Inspiron 14' },
  { kodeAset: 'AST-002', namaAset: 'Laptop Lenovo ThinkPad' },
  { kodeAset: 'AST-003', namaAset: 'Desktop PC Asus' },
  { kodeAset: 'AST-004', namaAset: 'Monitor Samsung 24"' },
  { kodeAset: 'AST-005', namaAset: 'Proyektor Epson EB-X41' },
  { kodeAset: 'AST-006', namaAset: 'Papan Tulis Interaktif' },
  { kodeAset: 'AST-007', namaAset: 'Meja Guru' },
  { kodeAset: 'AST-008', namaAset: 'Printer Canon iP2770' },
  { kodeAset: 'AST-009', namaAset: 'Scanner HP' },
  { kodeAset: 'AST-010', namaAset: 'UPS APC 1000VA' },
  { kodeAset: 'AST-011', namaAset: 'Switch Hub 24 Port' },
  { kodeAset: 'AST-012', namaAset: 'AC Split Daikin 1 PK' },
];

// ─────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────
const formatRupiah = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return '-';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value);
};

const statusColor: Record<StatusTiket, string> = {
  Open: 'error',
  Proses: 'processing',
  Selesai: 'success',
};

const prioritasColor: Record<Prioritas, string> = {
  Tinggi: 'red',
  Sedang: 'orange',
  Rendah: 'green',
};

// ─────────────────────────────────────────────
//  Component
// ─────────────────────────────────────────────
const Pemeliharaan: React.FC = () => {
  const { user } = useAuth();
  const isViewer = user?.role === 'VIEWER';
  const isMobile = useIsMobile(640);
  // ── State ──
  const [dataList, setDataList] = useState<Tiket[]>([]);
  const [filteredData, setFilteredData] = useState<Tiket[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLaporModal, setIsLaporModal] = useState<boolean>(false);
  const [isUpdateModal, setIsUpdateModal] = useState<boolean>(false);
  const [selectedTicket, setSelectedTicket] = useState<Tiket | null>(null);
  const [asetList, setAsetList] = useState<AsetOption[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusTiket | undefined>(undefined);
  const [prioritasFilter, setPrioritasFilter] = useState<Prioritas | undefined>(undefined);
  const [searchText, setSearchText] = useState<string>('');
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [uploadedFotoKerusakan, setUploadedFotoKerusakan] = useState<string | null>(null);
  const [uploadingFotoKerusakan, setUploadingFotoKerusakan] = useState<boolean>(false);
  const [uploadedFotoPerbaikan, setUploadedFotoPerbaikan] = useState<string | null>(null);
  const [uploadingFotoPerbaikan, setUploadingFotoPerbaikan] = useState<boolean>(false);
  const [isAiDiagnosisOpen, setIsAiDiagnosisOpen] = useState<boolean>(false);
  const [targetAssetForAi, setTargetAssetForAi] = useState<string | undefined>(undefined);

  const [laporForm] = Form.useForm();
  const [updateForm] = Form.useForm();

  const handleApplyAiDiagnosis = (data: DiagnosisData) => {
    setIsAiDiagnosisOpen(false);
    setIsLaporModal(true);

    let mappedPrioritas: Prioritas = 'Sedang';
    if (data.tingkatKeparahan === 'Rusak Berat') mappedPrioritas = 'Tinggi';
    if (data.tingkatKeparahan === 'Rusak Ringan') mappedPrioritas = 'Rendah';

    const fullDeskripsi = `[DIAGNOSIS AI VISION]\nGejala: ${data.gejalaKerusakan}\nKomponen: ${data.komponenTerdampak}\nRekomendasi Tindakan:\n${data.rekomendasiTindakan}\nSaran Preventif: ${data.saranPencegahan}`;

    laporForm.setFieldsValue({
      deskripsi: fullDeskripsi,
      prioritas: mappedPrioritas,
      biaya: data.estimasiBiayaPerbaikan,
    });
  };

  const handleScanAsset = (asset: any) => {
    setIsScannerOpen(false);
    setIsLaporModal(true);
    laporForm.setFieldsValue({
      kodeAset: asset.kode,
    });
    message.success(`Aset "${asset.nama}" (${asset.kode}) terpilih untuk pelaporan kerusakan.`);
  };

  // Watch status in update form to conditionally show Tanggal Selesai
  const updateStatus = Form.useWatch('status', updateForm) as StatusTiket | undefined;

  // ── Data Fetching ──
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/pemeliharaan');
      const mapped: Tiket[] = (res.data || []).map((t: any) => ({
        id: t.id,
        kodeTiket: t.kodeTiket,
        kodeAset: t.aset?.kode || '-',
        namaAset: t.aset?.nama || '-',
        pelapor: t.pelapor,
        tanggalLapor: t.createdAt ? dayjs(t.createdAt).format('YYYY-MM-DD') : '-',
        deskripsiKerusakan: t.deskripsi,
        estimasiBiaya: t.biaya || 0,
        biayaAktual: t.biaya,
        status: (t.status as StatusTiket) || 'Open',
        prioritas: 'Sedang',
        catatanTeknisi: t.catatanTeknisi,
        fotoKerusakan: t.fotoKerusakan || null,
        fotoPerbaikan: t.fotoPerbaikan || null,
        tanggalSelesai:
          t.status === 'Selesai' && t.updatedAt ? dayjs(t.updatedAt).format('YYYY-MM-DD') : undefined,
      }));
      setDataList(mapped);
    } catch {
      message.error('Gagal memuat data tiket pemeliharaan.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchAsetList = useCallback(async () => {
    try {
      const res = await api.get('/api/aset-tetap');
      setAsetList(
        (res.data || []).map((a: any) => ({
          kodeAset: a.kode,
          namaAset: a.nama,
        })),
      );
    } catch {
      message.error('Gagal memuat daftar aset.');
    }
  }, []);

  useEffect(() => {
    fetchData();
    fetchAsetList();
  }, [fetchData, fetchAsetList]);

  // ── Filter Logic ──
  useEffect(() => {
    let result = [...dataList];

    if (statusFilter) {
      result = result.filter((t) => t.status === statusFilter);
    }
    if (prioritasFilter) {
      result = result.filter((t) => t.prioritas === prioritasFilter);
    }
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      result = result.filter(
        (t) =>
          t.kodeTiket.toLowerCase().includes(q) ||
          t.namaAset.toLowerCase().includes(q) ||
          t.pelapor.toLowerCase().includes(q) ||
          t.deskripsiKerusakan.toLowerCase().includes(q),
      );
    }
    if (dateRange && dateRange[0] && dateRange[1]) {
      const start = dateRange[0].startOf('day');
      const end = dateRange[1].endOf('day');
      result = result.filter((t) => {
        const d = dayjs(t.tanggalLapor);
        return d.isAfter(start.subtract(1, 'ms')) && d.isBefore(end.add(1, 'ms'));
      });
    }

    setFilteredData(result);
  }, [dataList, statusFilter, prioritasFilter, searchText, dateRange]);

  // ── Summary Counts ──
  const countOpen = dataList.filter((t) => t.status === 'Open').length;
  const countProses = dataList.filter((t) => t.status === 'Proses').length;
  const countSelesai = dataList.filter((t) => t.status === 'Selesai').length;
  const countTotal = dataList.length;

  // ── Handlers ──
  const handleLapor = async (values: any) => {
    try {
      setIsLoading(true);
      const asetRes = await api.get('/api/aset-tetap');
      const foundAset = (asetRes.data || []).find((a: any) => a.kode === values.kodeAset);

      await api.post('/api/pemeliharaan', {
        asetId: foundAset ? foundAset.id : 1,
        pelapor: values.pelapor,
        deskripsi: values.deskripsiKerusakan,
        biaya: values.estimasiBiaya ? Number(values.estimasiBiaya) : 0,
        status: 'Open',
        fotoKerusakan: uploadedFotoKerusakan,
      });

      message.success('Laporan kerusakan berhasil dikirim!');
      setIsLaporModal(false);
      laporForm.resetFields();
      setUploadedFotoKerusakan(null);
      fetchData();
    } catch {
      message.error('Gagal mengirim laporan. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdate = async (values: any) => {
    if (!selectedTicket) return;
    try {
      setIsLoading(true);
      await api.put(`/api/pemeliharaan/${selectedTicket.id}`, {
        status: values.status,
        catatanTeknisi: values.catatanTeknisi,
        biaya: values.biayaAktual ? Number(values.biayaAktual) : undefined,
        fotoPerbaikan: uploadedFotoPerbaikan,
      });

      message.success('Tiket berhasil diperbarui!');
      setIsUpdateModal(false);
      setSelectedTicket(null);
      setUploadedFotoPerbaikan(null);
      updateForm.resetFields();
      fetchData();
    } catch {
      message.error('Gagal memperbarui tiket. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelesai = async (record: Tiket) => {
    try {
      setIsLoading(true);
      await api.put(`/api/pemeliharaan/${record.id}`, { status: 'Selesai' });
      message.success(`Tiket ${record.kodeTiket} ditandai Selesai.`);
      fetchData();
    } catch {
      message.error('Gagal menyelesaikan tiket.');
    } finally {
      setIsLoading(false);
    }
  };

  const openUpdateModal = (record: Tiket) => {
    setSelectedTicket(record);
    setUploadedFotoPerbaikan(record.fotoPerbaikan || null);
    updateForm.setFieldsValue({
      status: record.status,
      catatanTeknisi: record.catatanTeknisi || '',
      biayaAktual: record.biayaAktual,
      tanggalSelesai: record.tanggalSelesai ? dayjs(record.tanggalSelesai) : null,
    });
    setIsUpdateModal(true);
  };

  const handleResetFilter = () => {
    setStatusFilter(undefined);
    setPrioritasFilter(undefined);
    setSearchText('');
    setDateRange(null);
  };

  // ── Table Columns ──
  const columns: ColumnsType<Tiket> = [
    {
      title: 'No',
      key: 'no',
      width: 55,
      align: 'center',
      render: (_: any, __: any, index: number) => (
        <Text type="secondary">{index + 1}</Text>
      ),
    },
    {
      title: 'Kode Tiket',
      dataIndex: 'kodeTiket',
      key: 'kodeTiket',
      width: 150,
      render: (val: string) => (
        <Text strong style={{ color: '#1677ff', fontFamily: 'monospace' }}>
          {val}
        </Text>
      ),
    },
    {
      title: 'Kode Aset',
      dataIndex: 'kodeAset',
      key: 'kodeAset',
      width: 110,
      render: (val: string) => (
        <Text style={{ fontFamily: 'monospace', fontSize: 12 }}>{val}</Text>
      ),
    },
    {
      title: 'Nama Aset',
      dataIndex: 'namaAset',
      key: 'namaAset',
      width: 200,
      ellipsis: true,
      render: (val: string) => (
        <Tooltip title={val}>
          <Text strong>{val}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Pelapor',
      dataIndex: 'pelapor',
      key: 'pelapor',
      width: 140,
      render: (val: string) => (
        <Space size={4}>
          <UserOutlined style={{ color: '#8c8c8c' }} />
          <Text>{val}</Text>
        </Space>
      ),
    },
    {
      title: 'Tgl. Lapor',
      dataIndex: 'tanggalLapor',
      key: 'tanggalLapor',
      width: 120,
      align: 'center',
      sorter: (a, b) => dayjs(a.tanggalLapor).unix() - dayjs(b.tanggalLapor).unix(),
      render: (val: string) => (
        <Space size={4}>
          <CalendarOutlined style={{ color: '#8c8c8c' }} />
          <Text>{dayjs(val).format('DD/MM/YYYY')}</Text>
        </Space>
      ),
    },
    {
      title: 'Foto Bukti',
      key: 'fotoBukti',
      width: 100,
      align: 'center',
      render: (_: any, record: Tiket) => (
        <Space orientation="horizontal" size={4}>
          {record.fotoKerusakan ? (
            <Tooltip title="Foto Kerusakan">
              <Image
                src={record.fotoKerusakan}
                alt="Kerusakan"
                width={36}
                height={36}
                className="rounded object-cover border border-red-200"
                fallback="https://placehold.co/36x36?text=Foto"
              />
            </Tooltip>
          ) : null}
          {record.fotoPerbaikan ? (
            <Tooltip title="Foto Hasil Perbaikan">
              <Image
                src={record.fotoPerbaikan}
                alt="Perbaikan"
                width={36}
                height={36}
                className="rounded object-cover border border-green-200"
                fallback="https://placehold.co/36x36?text=Foto"
              />
            </Tooltip>
          ) : null}
          {!record.fotoKerusakan && !record.fotoPerbaikan && (
            <Text type="secondary" style={{ fontSize: 11 }}>-</Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Deskripsi Kerusakan',
      dataIndex: 'deskripsiKerusakan',
      key: 'deskripsiKerusakan',
      ellipsis: true,
      render: (val: string) => (
        <Tooltip title={val} placement="topLeft">
          <Text type="secondary" style={{ fontSize: 13 }}>{val}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Est. Biaya',
      dataIndex: 'estimasiBiaya',
      key: 'estimasiBiaya',
      width: 140,
      align: 'right',
      sorter: (a, b) => (a.estimasiBiaya || 0) - (b.estimasiBiaya || 0),
      render: (val: number) => (
        <Text style={{ color: '#fa8c16', fontWeight: 500 }}>{formatRupiah(val)}</Text>
      ),
    },
    {
      title: 'Biaya Aktual',
      dataIndex: 'biayaAktual',
      key: 'biayaAktual',
      width: 140,
      align: 'right',
      sorter: (a, b) => (a.biayaAktual || 0) - (b.biayaAktual || 0),
      render: (val: number | null) =>
        val !== null ? (
          <Text style={{ color: '#52c41a', fontWeight: 500 }}>{formatRupiah(val)}</Text>
        ) : (
          <Text type="secondary">-</Text>
        ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 110,
      align: 'center',
      filters: [
        { text: 'Open', value: 'Open' },
        { text: 'Proses', value: 'Proses' },
        { text: 'Selesai', value: 'Selesai' },
      ],
      onFilter: (value, record) => record.status === value,
      render: (val: StatusTiket) => (
        <Badge status={statusColor[val] as any} text={val} />
      ),
    },
    {
      title: 'Prioritas',
      dataIndex: 'prioritas',
      key: 'prioritas',
      width: 100,
      align: 'center',
      filters: [
        { text: 'Tinggi', value: 'Tinggi' },
        { text: 'Sedang', value: 'Sedang' },
        { text: 'Rendah', value: 'Rendah' },
      ],
      onFilter: (value, record) => record.prioritas === value,
      render: (val: Prioritas) => (
        <Tag color={prioritasColor[val]} style={{ fontWeight: 600 }}>
          {val}
        </Tag>
      ),
    },
    {
      title: 'Aksi',
      key: 'aksi',
      width: 170,
      align: 'center',
      fixed: 'right',
      render: (_: any, record: Tiket) =>
        isViewer ? (
          <Text type="secondary" style={{ fontSize: 12 }}>
            Pantau Status
          </Text>
        ) : (
          <Space size={6}>
            <Tooltip title="Detail / Update Tiket">
              <Button
                size="small"
                icon={<EditOutlined />}
                onClick={() => openUpdateModal(record)}
                style={{ borderColor: '#1677ff', color: '#1677ff' }}
              >
                Update
              </Button>
            </Tooltip>
            {record.status === 'Proses' && (
              <Popconfirm
                title="Tandai Selesai"
                description={`Yakin ingin menandai tiket ${record.kodeTiket} sebagai Selesai?`}
                onConfirm={() => handleSelesai(record)}
                okText="Ya, Selesai"
                cancelText="Batal"
                icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
              >
                <Tooltip title="Tandai sebagai Selesai">
                  <Button
                    size="small"
                    icon={<CheckCircleOutlined />}
                    style={{ borderColor: '#52c41a', color: '#52c41a' }}
                  >
                    Selesai
                  </Button>
                </Tooltip>
              </Popconfirm>
            )}
          </Space>
        ),
    },
  ];

  // ── Summary Card data ──
  const summaryCards = [
    {
      label: 'Open',
      value: countOpen,
      icon: <AlertOutlined style={{ fontSize: 28, color: '#ff4d4f' }} />,
      color: '#fff1f0',
      border: '#ffa39e',
      textColor: '#cf1322',
    },
    {
      label: 'Proses',
      value: countProses,
      icon: <ClockCircleOutlined style={{ fontSize: 28, color: '#1677ff' }} />,
      color: '#e6f4ff',
      border: '#91caff',
      textColor: '#0958d9',
    },
    {
      label: 'Selesai',
      value: countSelesai,
      icon: <CheckCircleOutlined style={{ fontSize: 28, color: '#52c41a' }} />,
      color: '#f6ffed',
      border: '#b7eb8f',
      textColor: '#389e0d',
    },
    {
      label: 'Total Tiket',
      value: countTotal,
      icon: <FileTextOutlined style={{ fontSize: 28, color: '#722ed1' }} />,
      color: '#f9f0ff',
      border: '#d3adf7',
      textColor: '#531dab',
    },
  ];

  // ─────────────────────────────────────────────
  //  Render
  // ─────────────────────────────────────────────
  return (
    <div>
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: '#1d1d1d' }}>
            <ToolOutlined className="mr-2 text-blue-600" />
            Pemeliharaan &amp; Perbaikan Aset
          </Title>
          <Text type="secondary">
            Sistem tiket pelaporan dan pemantauan perbaikan aset sekolah
          </Text>
        </div>
        <Space wrap>
          <Tooltip title="Refresh Data">
            <Button icon={<ReloadOutlined />} onClick={fetchData} loading={isLoading}>
              Refresh
            </Button>
          </Tooltip>
          <Button
            icon={<ThunderboltOutlined />}
            onClick={() => {
              setTargetAssetForAi(undefined);
              setIsAiDiagnosisOpen(true);
            }}
          >
            AI Vision Diagnosa
          </Button>
          <Button
            icon={<ScanOutlined className="text-blue-600" />}
            onClick={() => setIsScannerOpen(true)}
            className="border-blue-400 text-blue-600 hover:border-blue-600"
          >
            Scan QR Kerusakan
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setIsLaporModal(true)}
            style={{ background: '#1677ff' }}
          >
            Lapor Kerusakan
          </Button>
        </Space>
      </div>

      {/* ── Kanban Summary Cards ── */}
      <Row gutter={[16, 16]} className="mb-6">
        {summaryCards.map((card) => (
          <Col xs={24} sm={12} md={6} key={card.label}>
            <Card
              bordered
              style={{
                background: card.color,
                borderColor: card.border,
                borderRadius: 10,
              }}
              bodyStyle={{ padding: '16px 20px' }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <Text
                    style={{
                      fontSize: 13,
                      color: '#595959',
                      fontWeight: 500,
                      display: 'block',
                    }}
                  >
                    {card.label}
                  </Text>
                  <Title
                    level={2}
                    style={{ margin: '4px 0 0', color: card.textColor, lineHeight: 1 }}
                  >
                    {card.value}
                  </Title>
                  <Text style={{ fontSize: 11, color: '#8c8c8c' }}>tiket</Text>
                </div>
                <div
                  style={{
                    background: '#fff',
                    borderRadius: '50%',
                    padding: 12,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                  }}
                >
                  {card.icon}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* ── Filter Bar ── */}
      <Card
        bordered={false}
        style={{ borderRadius: 10, marginBottom: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
        bodyStyle={{ padding: '14px 20px' }}
      >
        <Row gutter={[12, 12]} align="middle">
          <Col>
            <FilterOutlined style={{ color: '#8c8c8c' }} />
            <Text type="secondary" className="ml-1 font-medium">
              Filter:
            </Text>
          </Col>
          <Col>
            <Select
              placeholder="Status"
              allowClear
              style={{ width: 140 }}
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as StatusTiket | undefined)}
            >
              <Option value="Open">
                <Badge status="error" text="Open" />
              </Option>
              <Option value="Proses">
                <Badge status="processing" text="Proses" />
              </Option>
              <Option value="Selesai">
                <Badge status="success" text="Selesai" />
              </Option>
            </Select>
          </Col>
          <Col>
            <Select
              placeholder="Prioritas"
              allowClear
              style={{ width: 140 }}
              value={prioritasFilter}
              onChange={(v) => setPrioritasFilter(v as Prioritas | undefined)}
            >
              <Option value="Tinggi">
                <Tag color="red">Tinggi</Tag>
              </Option>
              <Option value="Sedang">
                <Tag color="orange">Sedang</Tag>
              </Option>
              <Option value="Rendah">
                <Tag color="green">Rendah</Tag>
              </Option>
            </Select>
          </Col>
          <Col>
            <RangePicker
              value={dateRange as any}
              onChange={(v) => setDateRange(v as [Dayjs | null, Dayjs | null] | null)}
              format="DD/MM/YYYY"
              placeholder={['Tgl. Lapor Awal', 'Tgl. Lapor Akhir']}
              style={{ width: 280 }}
            />
          </Col>
          <Col flex="auto">
            <Input
              placeholder="Cari kode tiket, aset, pelapor, deskripsi…"
              prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
            />
          </Col>
          <Col>
            <Button onClick={handleResetFilter}>Reset</Button>
          </Col>
        </Row>
      </Card>

      {/* ── Main Table ── */}
      <Card
        bordered={false}
        style={{ borderRadius: 10, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
        bodyStyle={{ padding: 0 }}
      >
        <div className="px-5 py-3 flex items-center justify-between border-b border-gray-100">
          <Text strong>
            Daftar Tiket Pemeliharaan{' '}
            <Text type="secondary" style={{ fontWeight: 400 }}>
              ({filteredData.length} tiket)
            </Text>
          </Text>
        </div>
        {isMobile ? (
          isLoading ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : filteredData.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#71717a' }}>
              Belum ada tiket pemeliharaan
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredData.map((record) => (
                <div
                  key={record.id}
                  style={{
                    border: '1px solid #e4e4e7',
                    borderRadius: 10,
                    padding: 12,
                    background: '#fff',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <Text code style={{ fontSize: 11 }}>{record.kodeTiket}</Text>
                      <div style={{ fontWeight: 600, fontSize: 14, color: '#09090b', marginTop: 3 }}>
                        {record.namaAset}
                      </div>
                      <div style={{ fontSize: 12, color: '#71717a', marginTop: 2 }}>
                        Pelapor: {record.pelapor}
                      </div>
                    </div>
                    <Tag color={statusColor[record.status]} style={{ margin: 0, flexShrink: 0 }}>
                      {record.status}
                    </Tag>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#3f3f46', marginTop: 8 }}>
                    {record.deskripsiKerusakan}
                  </div>
                  {!isViewer && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 10, paddingTop: 8, borderTop: '1px solid #f4f4f5' }}>
                      <Button size="small" icon={<EditOutlined />} onClick={() => openUpdateModal(record)}>
                        Update
                      </Button>
                      {record.status === 'Proses' && (
                        <Popconfirm
                          title="Tandai Selesai"
                          description={`Yakin ingin menandai tiket ${record.kodeTiket} sebagai Selesai?`}
                          onConfirm={() => handleSelesai(record)}
                          okText="Ya, Selesai"
                          cancelText="Batal"
                        >
                          <Button size="small" type="primary" icon={<CheckCircleOutlined />}>
                            Selesai
                          </Button>
                        </Popconfirm>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        ) : (
          <Table<Tiket>
            columns={columns}
            dataSource={filteredData}
            rowKey="id"
            loading={isLoading}
            scroll={{ x: 1600 }}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total, range) =>
                `${range[0]}-${range[1]} dari ${total} tiket`,
              pageSizeOptions: ['10', '20', '50'],
            }}
            rowClassName={(record) =>
              record.prioritas === 'Tinggi' && record.status === 'Open'
                ? 'bg-red-50'
                : ''
            }
            size="middle"
          />
        )}
      </Card>

      {/* ══════════════════════════════════════════════
          Modal: Lapor Kerusakan
      ══════════════════════════════════════════════ */}
      <Modal
        title={
          <Space>
            <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />
            <span>Lapor Kerusakan Aset</span>
          </Space>
        }
        open={isLaporModal}
        onCancel={() => {
          setIsLaporModal(false);
          laporForm.resetFields();
        }}
        footer={null}
        width={620}
        destroyOnClose
      >
        <Divider style={{ margin: '12px 0 20px' }} />
        <Form
          form={laporForm}
          layout="vertical"
          onFinish={handleLapor}
          requiredMark="optional"
          initialValues={{ tanggalLapor: dayjs() }}
        >
          {/* Pilih Aset */}
          <Form.Item
            name="kodeAset"
            label={
              <div className="flex justify-between items-center w-full">
                <span>Pilih Aset <span className="text-red-500">*</span></span>
                <Button
                  size="small"
                  type="link"
                  icon={<ScanOutlined />}
                  onClick={() => setIsScannerOpen(true)}
                  className="p-0 text-blue-600 font-medium"
                >
                  Scan QR Stiker
                </Button>
              </div>
            }
            rules={[{ required: true, message: 'Aset wajib dipilih.' }]}
          >
            <Select
              showSearch
              placeholder="Cari dan pilih aset…"
              optionFilterProp="children"
              filterOption={(input, option) =>
                String(option?.children ?? '')
                  .toLowerCase()
                  .includes(input.toLowerCase())
              }
              allowClear
              size="large"
            >
              {asetList.map((a) => (
                <Option key={a.kodeAset} value={a.kodeAset}>
                  [{a.kodeAset}] {a.namaAset}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Row gutter={16}>
            {/* Pelapor */}
            <Col span={12}>
              <Form.Item
                name="pelapor"
                label="Nama Pelapor"
                rules={[{ required: true, message: 'Nama pelapor wajib diisi.' }]}
              >
                <Input
                  prefix={<UserOutlined />}
                  placeholder="Nama lengkap pelapor"
                  size="large"
                />
              </Form.Item>
            </Col>
            {/* Tanggal Lapor */}
            <Col span={12}>
              <Form.Item
                name="tanggalLapor"
                label="Tanggal Lapor"
                rules={[{ required: true, message: 'Tanggal wajib diisi.' }]}
              >
                <DatePicker
                  style={{ width: '100%' }}
                  format="DD/MM/YYYY"
                  size="large"
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            {/* Prioritas */}
            <Col span={12}>
              <Form.Item
                name="prioritas"
                label="Prioritas"
                rules={[{ required: true, message: 'Prioritas wajib dipilih.' }]}
              >
                <Select placeholder="Pilih prioritas" size="large">
                  <Option value="Tinggi">
                    <Tag color="red">Tinggi</Tag>
                  </Option>
                  <Option value="Sedang">
                    <Tag color="orange">Sedang</Tag>
                  </Option>
                  <Option value="Rendah">
                    <Tag color="green">Rendah</Tag>
                  </Option>
                </Select>
              </Form.Item>
            </Col>
            {/* Estimasi Biaya */}
            <Col span={12}>
              <Form.Item name="estimasiBiaya" label="Estimasi Biaya (Rp)">
                <InputNumber
                  prefix={<DollarOutlined />}
                  style={{ width: '100%' }}
                  min={0}
                  step={10000}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
                  parser={(v) => (v ? v.replace(/\./g, '') : '') as any}
                  placeholder="0"
                  size="large"
                />
              </Form.Item>
            </Col>
          </Row>

          {/* Deskripsi Kerusakan */}
          <Form.Item
            name="deskripsiKerusakan"
            label="Deskripsi Kerusakan"
            rules={[
              { required: true, message: 'Deskripsi kerusakan wajib diisi.' },
              { min: 10, message: 'Deskripsi minimal 10 karakter.' },
            ]}
          >
            <TextArea
              rows={4}
              placeholder="Jelaskan kerusakan yang terjadi secara detail…"
              showCount
              maxLength={500}
            />
          </Form.Item>

          {/* Foto Kerusakan */}
          <Form.Item label="Foto Bukti Kerusakan">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Upload
                maxCount={1}
                beforeUpload={async (file) => {
                  const formData = new FormData();
                  formData.append('file', file);
                  setUploadingFotoKerusakan(true);
                  try {
                    const res = await api.post('/api/upload/foto', formData, {
                      headers: { 'Content-Type': 'multipart/form-data' },
                    });
                    setUploadedFotoKerusakan(res.data.foto);
                    message.success('Foto kerusakan berhasil diunggah.');
                  } catch {
                    message.error('Gagal mengunggah foto kerusakan.');
                  } finally {
                    setUploadingFotoKerusakan(false);
                  }
                  return false;
                }}
                showUploadList={false}
                accept="image/*"
              >
                <Button icon={<UploadOutlined />} loading={uploadingFotoKerusakan}>
                  {uploadedFotoKerusakan ? 'Ganti Foto Kerusakan' : 'Unggah Foto Kerusakan'}
                </Button>
              </Upload>
              {uploadedFotoKerusakan && (
                <div className="flex items-center gap-3 p-2 bg-red-50 border border-red-200 rounded-lg">
                  <Image
                    src={uploadedFotoKerusakan}
                    alt="Foto Kerusakan"
                    width={60}
                    height={60}
                    className="rounded object-cover"
                  />
                  <div>
                    <Text strong className="text-xs text-red-600 block">
                      ✓ Foto kerusakan siap dikirim
                    </Text>
                    <Button
                      type="link"
                      danger
                      size="small"
                      className="!p-0"
                      onClick={() => setUploadedFotoKerusakan(null)}
                    >
                      Hapus Foto
                    </Button>
                  </div>
                </div>
              )}
            </Space>
          </Form.Item>

          <Divider style={{ margin: '8px 0 16px' }} />
          <div className="flex justify-end gap-2">
            <Button
              onClick={() => {
                setIsLaporModal(false);
                laporForm.resetFields();
              }}
            >
              Batal
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={isLoading}
              icon={<PlusOutlined />}
              style={{ background: '#ff4d4f' }}
            >
              Kirim Laporan
            </Button>
          </div>
        </Form>
      </Modal>

      {/* ══════════════════════════════════════════════
          Modal: Update Tiket (Teknisi)
      ══════════════════════════════════════════════ */}
      <Modal
        title={
          <Space>
            <ToolOutlined style={{ color: '#1677ff' }} />
            <span>
              Update Tiket —{' '}
              <Text strong style={{ color: '#1677ff' }}>
                {selectedTicket?.kodeTiket}
              </Text>
            </span>
          </Space>
        }
        open={isUpdateModal}
        onCancel={() => {
          setIsUpdateModal(false);
          setSelectedTicket(null);
          updateForm.resetFields();
        }}
        footer={null}
        width={580}
        destroyOnClose
      >
        <Divider style={{ margin: '12px 0 16px' }} />

        {/* Ticket Info Summary */}
        {selectedTicket && (
          <div
            className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4"
            style={{ fontSize: 13 }}
          >
            <Row gutter={8}>
              <Col span={12}>
                <Text type="secondary">Aset:</Text>{' '}
                <Text strong>{selectedTicket.namaAset}</Text>
              </Col>
              <Col span={12}>
                <Text type="secondary">Pelapor:</Text>{' '}
                <Text strong>{selectedTicket.pelapor}</Text>
              </Col>
              <Col span={24} style={{ marginTop: 4 }}>
                <Text type="secondary">Kerusakan:</Text>{' '}
                <Text>{selectedTicket.deskripsiKerusakan}</Text>
              </Col>
            </Row>
          </div>
        )}

        <Form
          form={updateForm}
          layout="vertical"
          onFinish={handleUpdate}
          requiredMark="optional"
        >
          {/* Status */}
          <Form.Item
            name="status"
            label="Status Tiket"
            rules={[{ required: true, message: 'Status wajib dipilih.' }]}
          >
            <Select size="large" placeholder="Pilih status">
              <Option value="Open">
                <Badge status="error" text="Open" />
              </Option>
              <Option value="Proses">
                <Badge status="processing" text="Proses (Sedang Dikerjakan)" />
              </Option>
              <Option value="Selesai">
                <Badge status="success" text="Selesai" />
              </Option>
            </Select>
          </Form.Item>

          {/* Catatan Teknisi */}
          <Form.Item name="catatanTeknisi" label="Catatan Teknisi">
            <TextArea
              rows={3}
              placeholder="Tuliskan catatan perbaikan, temuan, atau tindakan yang dilakukan…"
              showCount
              maxLength={300}
            />
          </Form.Item>

          <Row gutter={16}>
            {/* Biaya Aktual */}
            <Col span={updateStatus === 'Selesai' ? 12 : 24}>
              <Form.Item name="biayaAktual" label="Biaya Aktual (Rp)">
                <InputNumber
                  prefix={<DollarOutlined />}
                  style={{ width: '100%' }}
                  min={0}
                  step={10000}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
                  parser={(v) => (v ? v.replace(/\./g, '') : '') as any}
                  placeholder="0"
                  size="large"
                />
              </Form.Item>
            </Col>

            {/* Tanggal Selesai — only when status = Selesai */}
            {updateStatus === 'Selesai' && (
              <Col span={12}>
                <Form.Item
                  name="tanggalSelesai"
                  label="Tanggal Selesai"
                  rules={[
                    {
                      required: updateStatus === 'Selesai',
                      message: 'Tanggal selesai wajib diisi.',
                    },
                  ]}
                >
                  <DatePicker
                    style={{ width: '100%' }}
                    format="DD/MM/YYYY"
                    size="large"
                    defaultValue={dayjs()}
                  />
                </Form.Item>
              </Col>
            )}
          </Row>

          {/* Foto Hasil Perbaikan */}
          <Form.Item label="Foto Hasil Perbaikan (Opsional / Bukti Selesai)">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Upload
                maxCount={1}
                beforeUpload={async (file) => {
                  const formData = new FormData();
                  formData.append('file', file);
                  setUploadingFotoPerbaikan(true);
                  try {
                    const res = await api.post('/api/upload/foto', formData, {
                      headers: { 'Content-Type': 'multipart/form-data' },
                    });
                    setUploadedFotoPerbaikan(res.data.foto);
                    message.success('Foto hasil perbaikan berhasil diunggah.');
                  } catch {
                    message.error('Gagal mengunggah foto perbaikan.');
                  } finally {
                    setUploadingFotoPerbaikan(false);
                  }
                  return false;
                }}
                showUploadList={false}
                accept="image/*"
              >
                <Button icon={<UploadOutlined />} loading={uploadingFotoPerbaikan}>
                  {uploadedFotoPerbaikan ? 'Ganti Foto Perbaikan' : 'Unggah Foto Hasil Perbaikan'}
                </Button>
              </Upload>
              {uploadedFotoPerbaikan && (
                <div className="flex items-center gap-3 p-2 bg-green-50 border border-green-200 rounded-lg">
                  <Image
                    src={uploadedFotoPerbaikan}
                    alt="Foto Perbaikan"
                    width={60}
                    height={60}
                    className="rounded object-cover"
                  />
                  <div>
                    <Text strong className="text-xs text-green-600 block">
                      ✓ Foto perbaikan terlampir
                    </Text>
                    <Button
                      type="link"
                      danger
                      size="small"
                      className="!p-0"
                      onClick={() => setUploadedFotoPerbaikan(null)}
                    >
                      Hapus Foto
                    </Button>
                  </div>
                </div>
              )}
            </Space>
          </Form.Item>

          <Divider style={{ margin: '8px 0 16px' }} />
          <div className="flex justify-end gap-2">
            <Button
              onClick={() => {
                setIsUpdateModal(false);
                setSelectedTicket(null);
                updateForm.resetFields();
              }}
            >
              Batal
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={isLoading}
              icon={<EditOutlined />}
            >
              Simpan Perubahan
            </Button>
          </div>
        </Form>
      </Modal>

      {/* ── Modal Scan QR / Barcode Langsung ── */}
      <QRScannerModal
        open={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onSelectAsset={handleScanAsset}
      />

      {/* ── Modal AI Vision Diagnosis Kerusakan ── */}
      <AiDiagnosisKerusakanModal
        open={isAiDiagnosisOpen}
        onClose={() => setIsAiDiagnosisOpen(false)}
        namaAset={targetAssetForAi}
        onApplyDiagnosis={handleApplyAiDiagnosis}
      />
    </div>
  );
};

export default Pemeliharaan;
