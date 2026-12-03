import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api';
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
  Divider,
  Radio,
  message,
  Tooltip,
  Descriptions,
  Badge,
  Statistic,
  Skeleton,
} from 'antd';
import {
  PlusOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  EyeOutlined,
  ShoppingCartOutlined,
  ClockCircleOutlined,
  CheckOutlined,
  InboxOutlined,
  FilterOutlined,
  ReloadOutlined,
  ThunderboltOutlined,
  PrinterOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { Dayjs } from 'dayjs';
import 'dayjs/locale/id';
import ScanNotaAiModal, { type ScanResultData } from '../../components/AI/ScanNotaAiModal';
import BeritaAcaraPengadaanModal, { type PengadaanPrintData } from '../../components/Report/BeritaAcaraPengadaanModal';

dayjs.locale('id');

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;
const { RangePicker } = DatePicker;

// ─────────────────────────────────────────────
//  Types
// ─────────────────────────────────────────────

type StatusPengadaan = 'Pending' | 'Disetujui' | 'Ditolak' | 'Penerimaan';

interface PengadaanRecord {
  id: number;
  nomorUsulan: string;
  tanggal: string;
  namaBarang: string;
  spesifikasi: string;
  qty: number;
  satuan: string;
  estimasiHargaPerUnit: number;
  totalEstimasi: number;
  unitPengaju: string;
  alasanPengadaan: string;
  status: StatusPengadaan;
  catatanApproval?: string;
  tanggalApproval?: string;
  // Penerimaan
  kodePenerimaan?: string;
  tanggalTerima?: string;
  qtyDiterima?: number;
  kondisiBarang?: string;
  catatanPenerimaan?: string;
  namaPenerima?: string;
}

// ─────────────────────────────────────────────
//  Mock Data
// ─────────────────────────────────────────────

const MOCK_DATA: PengadaanRecord[] = [
  {
    id: 1,
    nomorUsulan: 'USL-2024-001',
    tanggal: '2024-01-15',
    namaBarang: 'Laptop Lenovo IdeaPad',
    spesifikasi: 'Intel Core i5, RAM 8GB, SSD 512GB',
    qty: 5,
    satuan: 'Unit',
    estimasiHargaPerUnit: 8500000,
    totalEstimasi: 42500000,
    unitPengaju: 'Jurusan TKJ',
    alasanPengadaan: 'Laptop lama sudah tidak dapat digunakan untuk praktek',
    status: 'Pending',
  },
  {
    id: 2,
    nomorUsulan: 'USL-2024-002',
    tanggal: '2024-01-18',
    namaBarang: 'Proyektor Epson EB-X41',
    spesifikasi: 'XGA 1024x768, 3600 Lumens, HDMI',
    qty: 3,
    satuan: 'Unit',
    estimasiHargaPerUnit: 4200000,
    totalEstimasi: 12600000,
    unitPengaju: 'Jurusan MM',
    alasanPengadaan: 'Proyektor kelas rusak dan tidak dapat diperbaiki',
    status: 'Disetujui',
    catatanApproval: 'Disetujui sesuai kebutuhan anggaran',
    tanggalApproval: '2024-01-20',
  },
  {
    id: 3,
    nomorUsulan: 'USL-2024-003',
    tanggal: '2024-01-20',
    namaBarang: 'Kursi Ergonomis Kantor',
    spesifikasi: 'Kursi putar dengan sandaran punggung tinggi, material mesh',
    qty: 10,
    satuan: 'Unit',
    estimasiHargaPerUnit: 1200000,
    totalEstimasi: 12000000,
    unitPengaju: 'Tata Usaha',
    alasanPengadaan: 'Penggantian kursi yang sudah rusak di ruang TU',
    status: 'Ditolak',
    catatanApproval: 'Anggaran belum tersedia, akan diproses di periode berikutnya',
    tanggalApproval: '2024-01-22',
  },
  {
    id: 4,
    nomorUsulan: 'USL-2024-004',
    tanggal: '2024-01-22',
    namaBarang: 'Mesin Jahit Industrial',
    spesifikasi: 'Mesin jahit 1 jarum kecepatan tinggi, daya 400W',
    qty: 4,
    satuan: 'Unit',
    estimasiHargaPerUnit: 3500000,
    totalEstimasi: 14000000,
    unitPengaju: 'Jurusan Tata Busana',
    alasanPengadaan: 'Penambahan mesin untuk meningkatkan kapasitas praktek siswa',
    status: 'Penerimaan',
    catatanApproval: 'Disetujui untuk penambahan fasilitas praktek',
    tanggalApproval: '2024-01-25',
    kodePenerimaan: 'RCV-2024-004',
    tanggalTerima: '2024-02-01',
    qtyDiterima: 4,
    kondisiBarang: 'Baik',
    catatanPenerimaan: 'Semua unit diterima dalam kondisi baik dan lengkap',
    namaPenerima: 'Budi Santoso, S.Pd.',
  },
  {
    id: 5,
    nomorUsulan: 'USL-2024-005',
    tanggal: '2024-02-01',
    namaBarang: 'Switch Manageable 24-Port',
    spesifikasi: 'Cisco SG350-28, Layer 3, PoE+',
    qty: 2,
    satuan: 'Unit',
    estimasiHargaPerUnit: 6800000,
    totalEstimasi: 13600000,
    unitPengaju: 'Jurusan TKJ',
    alasanPengadaan: 'Upgrade jaringan laboratorium komputer',
    status: 'Pending',
  },
];

// ─────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────

const formatRupiah = (value?: number): string => {
  if (value === undefined || value === null) return '-';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value);
};

const generateNomorUsulan = (): string => {
  const year = dayjs().year();
  const seq = String(Math.floor(Math.random() * 900) + 100);
  return `USL-${year}-${seq}`;
};

const generateKodePenerimaan = (nomorUsulan: string): string =>
  nomorUsulan.replace('USL', 'RCV');

const STATUS_COLOR: Record<StatusPengadaan, string> = {
  Pending: 'orange',
  Disetujui: 'green',
  Ditolak: 'red',
  Penerimaan: 'blue',
};

const STATUS_ICON: Record<StatusPengadaan, React.ReactNode> = {
  Pending: <ClockCircleOutlined />,
  Disetujui: <CheckCircleOutlined />,
  Ditolak: <CloseCircleOutlined />,
  Penerimaan: <InboxOutlined />,
};

// ─────────────────────────────────────────────
//  Component
// ─────────────────────────────────────────────

const PengadaanPage: React.FC = () => {
  const isMobile = useIsMobile(640);
  // ── State ──────────────────────────────────
  const [dataList, setDataList] = useState<PengadaanRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isCreateModal, setIsCreateModal] = useState<boolean>(false);
  const [isApprovalModal, setIsApprovalModal] = useState<boolean>(false);
  const [isPenerimaanModal, setIsPenerimaanModal] = useState<boolean>(false);
  const [isDetailModal, setIsDetailModal] = useState<boolean>(false);
  const [selectedRecord, setSelectedRecord] = useState<PengadaanRecord | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [isScanAiOpen, setIsScanAiOpen] = useState<boolean>(false);
  const [kategoriList, setKategoriList] = useState<{ id: number; nama: string }[]>([]);
  const [ruanganList, setRuanganList] = useState<{ id: number; nama: string }[]>([]);
  const [satuanList, setSatuanList] = useState<{ id: number; nama: string }[]>([]);
  const [tujuanStok, setTujuanStok] = useState<'ASET' | 'BHP' | 'NONE'>('ASET');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);
  const [printData, setPrintData] = useState<PengadaanPrintData | null>(null);

  const [createForm] = Form.useForm();
  const [approvalForm] = Form.useForm();
  const [penerimaanForm] = Form.useForm();

  const handleApplyAiScan = async (scanData: ScanResultData) => {
    setIsLoading(true);
    try {
      let createdCount = 0;
      for (let i = 0; i < scanData.items.length; i++) {
        const it = scanData.items[i];
        const nomor = `${generateNomorUsulan()}-${i + 1}`;
        const payload = {
          nomor: nomor,
          tanggal: scanData.tanggal ? dayjs(scanData.tanggal).toISOString() : new Date().toISOString(),
          namaBarang: it.namaBarang,
          qty: it.qty,
          estimasiHarga: it.totalHarga,
          unitPengaju: `Pengadaan Sarpras / ${scanData.namaToko}`,
          status: 'Pending',
        };
        await api.post('/api/pengadaan', payload);
        createdCount++;
      }
      message.success(`Berhasil menambahkan ${createdCount} usulan pengadaan dari nota ${scanData.namaToko}!`);
      fetchData();
    } catch (err) {
      message.error('Gagal menerapkan data nota ke pengadaan.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Data Fetching ──────────────────────────
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/pengadaan');
      const mapped: PengadaanRecord[] = (res.data || []).map((p: any) => ({
        id: p.id,
        nomorUsulan: p.nomor,
        tanggal: p.tanggal ? dayjs(p.tanggal).format('YYYY-MM-DD') : '-',
        namaBarang: p.namaBarang,
        spesifikasi: '',
        qty: p.qty,
        satuan: 'Unit',
        estimasiHargaPerUnit: p.estimasiHarga / (p.qty || 1),
        totalEstimasi: p.estimasiHarga,
        unitPengaju: p.unitPengaju,
        alasanPengadaan: '',
        status: (p.status as StatusPengadaan) || 'Pending',
      }));
      setDataList(mapped);
    } catch {
      message.error('Gagal memuat data pengadaan.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    Promise.all([
      api.get('/api/master/kategori'),
      api.get('/api/ruangan'),
      api.get('/api/master/satuan'),
    ])
      .then(([katRes, ruanRes, satRes]) => {
        setKategoriList(katRes.data || []);
        setRuanganList(ruanRes.data || []);
        setSatuanList(satRes.data || []);
      })
      .catch(() => {});
  }, [fetchData]);

  // ── Filtered Data ──────────────────────────
  const filteredData = dataList.filter((item) => {
    const matchStatus = statusFilter ? item.status === statusFilter : true;
    const matchDate =
      dateRange && dateRange[0] && dateRange[1]
        ? dayjs(item.tanggal).isSame(dateRange[0], 'day') ||
          dayjs(item.tanggal).isSame(dateRange[1], 'day') ||
          (dayjs(item.tanggal).isAfter(dateRange[0], 'day') &&
            dayjs(item.tanggal).isBefore(dateRange[1], 'day'))
        : true;
    return matchStatus && matchDate;
  });

  // ── Summary Stats ──────────────────────────
  const totalUsulan = dataList.length;
  const totalPending = dataList.filter((d) => d.status === 'Pending').length;
  const totalDisetujui = dataList.filter((d) => d.status === 'Disetujui').length;
  const totalDitolak = dataList.filter((d) => d.status === 'Ditolak').length;
  const totalPenerimaan = dataList.filter((d) => d.status === 'Penerimaan').length;

  // ── Handlers ──────────────────────────────

  const handleCreate = async () => {
    try {
      const values = await createForm.validateFields();
      setIsLoading(true);

      const payload = {
        nomor: values.nomorUsulan,
        tanggal: values.tanggal ? dayjs(values.tanggal).toISOString() : new Date().toISOString(),
        namaBarang: values.namaBarang,
        qty: Number(values.qty),
        estimasiHarga: Number(values.qty) * Number(values.estimasiHargaPerUnit),
        unitPengaju: values.unitPengaju,
        status: 'Pending',
      };

      await api.post('/api/pengadaan', payload);
      message.success(`Usulan ${values.nomorUsulan} berhasil dibuat!`);
      setIsCreateModal(false);
      createForm.resetFields();
      fetchData();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error('Gagal membuat usulan pengadaan.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproval = async () => {
    try {
      const values = await approvalForm.validateFields();
      if (!selectedRecord) return;
      setIsLoading(true);

      const newStatus = values.keputusan === 'setuju' ? 'Disetujui' : 'Ditolak';
      await api.put(`/api/pengadaan/${selectedRecord.id}/status`, { status: newStatus });

      message.success(
        `Usulan ${selectedRecord.nomorUsulan} telah ${newStatus === 'Disetujui' ? 'disetujui' : 'ditolak'}.`,
      );
      setIsApprovalModal(false);
      setSelectedRecord(null);
      approvalForm.resetFields();
      fetchData();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error('Gagal memproses approval.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePenerimaan = async () => {
    try {
      const values = await penerimaanForm.validateFields();
      if (!selectedRecord) return;
      setIsLoading(true);

      const res = await api.put(`/api/pengadaan/${selectedRecord.id}/terima`, {
        qtyDiterima: values.qtyDiterima,
        tanggalTerima: values.tanggalTerima ? dayjs(values.tanggalTerima).toISOString() : undefined,
        tujuanStok,
        kategoriId: values.kategoriId,
        ruanganId: values.ruanganId,
        satuanId: values.satuanId,
        kondisiBarang: values.kondisiBarang,
      });

      const syncedCount = res.data?.syncedCount || 0;
      if (tujuanStok === 'ASET' && syncedCount > 0) {
        message.success(`Penerimaan dicatat & ${syncedCount} unit otomatis didaftarkan ke Aset Tetap (KIB)!`);
      } else if (tujuanStok === 'BHP' && syncedCount > 0) {
        message.success(`Penerimaan dicatat & +${syncedCount} stok otomatis ditambahkan ke BHP!`);
      } else {
        message.success(`Penerimaan fisik untuk ${selectedRecord.nomorUsulan} berhasil dicatat!`);
      }
      setIsPenerimaanModal(false);
      setSelectedRecord(null);
      penerimaanForm.resetFields();
      fetchData();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error('Gagal mencatat penerimaan.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Open Modal Helpers ─────────────────────

  const openApprovalModal = (record: PengadaanRecord) => {
    setSelectedRecord(record);
    approvalForm.setFieldsValue({
      tanggalApproval: dayjs(),
    });
    setIsApprovalModal(true);
  };

  const openPenerimaanModal = (record: PengadaanRecord) => {
    setSelectedRecord(record);
    setTujuanStok('ASET');
    penerimaanForm.setFieldsValue({
      kodePenerimaan: generateKodePenerimaan(record.nomorUsulan),
      tanggalTerima: dayjs(),
      qtyDiterima: record.qty,
      kondisiBarang: 'Baik',
    });
    setIsPenerimaanModal(true);
  };

  const openPrintPengadaanModal = (record: PengadaanRecord) => {
    setPrintData({
      nomorUsulan: record.nomorUsulan,
      tanggalPengajuan: record.tanggal,
      namaBarang: record.namaBarang,
      qty: record.qty,
      satuan: record.satuan || 'Unit',
      estimasiHarga: record.totalEstimasi || 0,
      unitPengaju: record.unitPengaju,
      status: record.status,
      kodePenerimaan: record.kodePenerimaan,
      tanggalTerima: record.tanggalTerima,
      qtyDiterima: record.qtyDiterima,
      kondisiBarang: record.kondisiBarang,
      namaPenerima: record.namaPenerima,
      catatanPenerimaan: record.catatanPenerimaan,
    });
    setIsPrintModalOpen(true);
  };

  const openDetailModal = (record: PengadaanRecord) => {
    setSelectedRecord(record);
    setIsDetailModal(true);
  };

  const openCreateModal = () => {
    createForm.resetFields();
    createForm.setFieldsValue({
      nomorUsulan: generateNomorUsulan(),
      tanggal: dayjs(),
    });
    setIsCreateModal(true);
  };

  // ── Table Columns ──────────────────────────

  const columns: ColumnsType<PengadaanRecord> = [
    {
      title: 'No',
      key: 'no',
      width: 55,
      align: 'center',
      render: (_: unknown, __: unknown, index: number) => (
        <Text type="secondary">{index + 1}</Text>
      ),
    },
    {
      title: 'Nomor Usulan',
      dataIndex: 'nomorUsulan',
      key: 'nomorUsulan',
      width: 150,
      render: (val: string) => (
        <Text strong style={{ color: '#1677ff', fontFamily: 'monospace' }}>
          {val}
        </Text>
      ),
    },
    {
      title: 'Tanggal',
      dataIndex: 'tanggal',
      key: 'tanggal',
      width: 110,
      render: (val: string) => dayjs(val).format('DD MMM YYYY'),
      sorter: (a, b) => dayjs(a.tanggal).unix() - dayjs(b.tanggal).unix(),
    },
    {
      title: 'Nama Barang',
      dataIndex: 'namaBarang',
      key: 'namaBarang',
      render: (val: string, record: PengadaanRecord) => (
        <div>
          <Text strong>{val}</Text>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.spesifikasi.length > 40
              ? `${record.spesifikasi.slice(0, 40)}…`
              : record.spesifikasi}
          </Text>
        </div>
      ),
    },
    {
      title: 'Qty',
      dataIndex: 'qty',
      key: 'qty',
      width: 80,
      align: 'center',
      render: (val: number, record: PengadaanRecord) => (
        <span>
          {val} <Text type="secondary">{record.satuan}</Text>
        </span>
      ),
    },
    {
      title: 'Estimasi Harga',
      key: 'estimasi',
      width: 180,
      align: 'right',
      render: (_: unknown, record: PengadaanRecord) => (
        <div>
          <Text strong style={{ color: '#52c41a' }}>
            {formatRupiah(record.totalEstimasi)}
          </Text>
          <br />
          <Text type="secondary" style={{ fontSize: 11 }}>
            @{formatRupiah(record.estimasiHargaPerUnit)}
          </Text>
        </div>
      ),
      sorter: (a, b) => a.totalEstimasi - b.totalEstimasi,
    },
    {
      title: 'Unit Pengaju',
      dataIndex: 'unitPengaju',
      key: 'unitPengaju',
      width: 150,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 130,
      align: 'center',
      render: (status: StatusPengadaan) => (
        <Tag
          color={STATUS_COLOR[status]}
          icon={STATUS_ICON[status]}
          style={{ fontWeight: 600, padding: '2px 10px' }}
        >
          {status}
        </Tag>
      ),
      filters: [
        { text: 'Pending', value: 'Pending' },
        { text: 'Disetujui', value: 'Disetujui' },
        { text: 'Ditolak', value: 'Ditolak' },
        { text: 'Penerimaan', value: 'Penerimaan' },
      ],
      onFilter: (value, record) => record.status === value,
    },
    {
      title: 'Aksi',
      key: 'aksi',
      width: 160,
      align: 'center',
      fixed: 'right',
      render: (_: unknown, record: PengadaanRecord) => (
        <Space size={4}>
          {record.status === 'Pending' && (
            <Tooltip title="Proses Approval">
              <Button
                type="primary"
                size="small"
                icon={<CheckCircleOutlined />}
                style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                onClick={() => openApprovalModal(record)}
              >
                Approval
              </Button>
            </Tooltip>
          )}
          {record.status === 'Disetujui' && (
            <Tooltip title="Catat Penerimaan Fisik">
              <Button
                type="primary"
                size="small"
                icon={<InboxOutlined />}
                style={{ backgroundColor: '#1677ff', borderColor: '#1677ff' }}
                onClick={() => openPenerimaanModal(record)}
              >
                Terima Fisik
              </Button>
            </Tooltip>
          )}
          <Tooltip title="Cetak Surat / Berita Acara">
            <Button
              size="small"
              icon={<PrinterOutlined />}
              onClick={() => openPrintPengadaanModal(record)}
              style={{ color: '#1e3a8a', borderColor: '#bfdbfe', background: '#eff6ff' }}
            />
          </Tooltip>
          <Tooltip title="Lihat Detail">
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => openDetailModal(record)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  // ─────────────────────────────────────────────
  //  Render
  // ─────────────────────────────────────────────

  return (
    <div>
      {/* ── Page Header ─────────────────────── */}
      <div className="mb-6">
        <Title level={3} style={{ margin: 0, color: '#1e293b' }}>
          <ShoppingCartOutlined className="mr-2 text-blue-600" />
          Manajemen Pengadaan Barang
        </Title>
        <Text type="secondary">
          Kelola usulan pengadaan, proses persetujuan, dan catat penerimaan fisik barang
        </Text>
      </div>

      {/* ── Summary Cards ───────────────────── */}
      <Row gutter={[16, 16]} className="mb-6">
        <Col xs={12} sm={12} md={6}>
          <Card
            bordered={false}
            style={{ borderLeft: '4px solid #1677ff', borderRadius: 8 }}
            bodyStyle={{ padding: '16px 20px' }}
          >
            <Statistic
              title={<Text style={{ fontSize: 13, color: '#64748b' }}>Total Usulan</Text>}
              value={totalUsulan}
              prefix={<ShoppingCartOutlined style={{ color: '#1677ff', marginRight: 6 }} />}
              valueStyle={{ color: '#1677ff', fontSize: 26, fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={12} md={6}>
          <Card
            bordered={false}
            style={{ borderLeft: '4px solid #fa8c16', borderRadius: 8 }}
            bodyStyle={{ padding: '16px 20px' }}
          >
            <Statistic
              title={<Text style={{ fontSize: 13, color: '#64748b' }}>Pending</Text>}
              value={totalPending}
              prefix={<ClockCircleOutlined style={{ color: '#fa8c16', marginRight: 6 }} />}
              valueStyle={{ color: '#fa8c16', fontSize: 26, fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={12} md={6}>
          <Card
            bordered={false}
            style={{ borderLeft: '4px solid #52c41a', borderRadius: 8 }}
            bodyStyle={{ padding: '16px 20px' }}
          >
            <Statistic
              title={<Text style={{ fontSize: 13, color: '#64748b' }}>Disetujui</Text>}
              value={totalDisetujui}
              prefix={<CheckCircleOutlined style={{ color: '#52c41a', marginRight: 6 }} />}
              valueStyle={{ color: '#52c41a', fontSize: 26, fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={12} md={6}>
          <Card
            bordered={false}
            style={{ borderLeft: '4px solid #ff4d4f', borderRadius: 8 }}
            bodyStyle={{ padding: '16px 20px' }}
          >
            <Statistic
              title={<Text style={{ fontSize: 13, color: '#64748b' }}>Ditolak</Text>}
              value={totalDitolak}
              prefix={<CloseCircleOutlined style={{ color: '#ff4d4f', marginRight: 6 }} />}
              valueStyle={{ color: '#ff4d4f', fontSize: 26, fontWeight: 700 }}
            />
          </Card>
        </Col>
      </Row>

      {/* ── Main Table Card ──────────────────── */}
      <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <Space wrap>
            <FilterOutlined style={{ color: '#64748b' }} />
            <Select
              placeholder="Filter Status"
              allowClear
              style={{ width: 160 }}
              value={statusFilter || undefined}
              onChange={(v) => setStatusFilter(v ?? '')}
            >
              <Option value="Pending">
                <Tag color="orange">Pending</Tag>
              </Option>
              <Option value="Disetujui">
                <Tag color="green">Disetujui</Tag>
              </Option>
              <Option value="Ditolak">
                <Tag color="red">Ditolak</Tag>
              </Option>
              <Option value="Penerimaan">
                <Tag color="blue">Penerimaan</Tag>
              </Option>
            </Select>
            <RangePicker
              onChange={(dates) =>
                setDateRange(dates as [Dayjs | null, Dayjs | null] | null)
              }
              format="DD MMM YYYY"
              placeholder={['Tanggal Mulai', 'Tanggal Akhir']}
            />
            <Tooltip title="Refresh data">
              <Button icon={<ReloadOutlined />} onClick={fetchData} />
            </Tooltip>
          </Space>
          <Space wrap>
            <Button
              icon={<ThunderboltOutlined />}
              onClick={() => setIsScanAiOpen(true)}
            >
              Scan Nota AI
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={openCreateModal}
              style={{ borderRadius: 6, fontWeight: 600 }}
            >
              Buat Usulan
            </Button>
          </Space>
        </div>

        {/* Badge info */}
        <div className="mb-3 flex items-center gap-2">
          <Badge
            count={filteredData.length}
            style={{ backgroundColor: '#1677ff' }}
            showZero
          />
          <Text type="secondary" style={{ fontSize: 13 }}>
            usulan ditemukan
          </Text>
          {totalPenerimaan > 0 && (
            <>
              <Divider type="vertical" />
              <Badge count={totalPenerimaan} style={{ backgroundColor: '#1677ff' }} />
              <Text type="secondary" style={{ fontSize: 13 }}>
                sudah diterima
              </Text>
            </>
          )}
        </div>

        {isMobile ? (
          isLoading ? (
            <Skeleton active paragraph={{ rows: 4 }} />
          ) : filteredData.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#71717a' }}>
              Belum ada data pengadaan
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
                      <Text code style={{ fontSize: 11 }}>{record.nomorUsulan}</Text>
                      <div style={{ fontWeight: 600, fontSize: 14, color: '#09090b', marginTop: 3 }}>
                        {record.namaBarang}
                      </div>
                      <div style={{ fontSize: 12, color: '#71717a', marginTop: 2 }}>
                        {record.qty} {record.satuan} · {record.unitPengaju}
                      </div>
                    </div>
                    <Tag color={STATUS_COLOR[record.status]} style={{ margin: 0, flexShrink: 0 }}>
                      {record.status}
                    </Tag>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 8, borderTop: '1px solid #f4f4f5' }}>
                    <Text strong style={{ fontSize: 13 }}>
                      {formatRupiah(record.totalEstimasi)}
                    </Text>
                    <Space size={6}>
                      {record.status === 'Pending' && (
                        <Button size="small" type="primary" onClick={() => openApprovalModal(record)}>
                          Approval
                        </Button>
                      )}
                      {record.status === 'Disetujui' && (
                        <Button size="small" type="primary" onClick={() => openPenerimaanModal(record)}>
                          Terima
                        </Button>
                      )}
                      <Button size="small" icon={<PrinterOutlined />} onClick={() => openPrintPengadaanModal(record)} />
                      <Button size="small" icon={<EyeOutlined />} onClick={() => openDetailModal(record)} />
                    </Space>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <Table<PengadaanRecord>
            columns={columns}
            dataSource={filteredData}
            rowKey="id"
            loading={isLoading}
            scroll={{ x: 1200 }}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total, range) => `${range[0]}-${range[1]} dari ${total} data`,
            }}
            rowClassName={(record) =>
              record.status === 'Pending'
                ? 'bg-orange-50 hover:bg-orange-100'
                : ''
            }
            bordered={false}
            style={{ borderRadius: 8 }}
          />
        )}
      </Card>

      {/* ═══════════════════════════════════════
          MODAL: Buat Usulan
      ═══════════════════════════════════════ */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <PlusOutlined style={{ color: '#1677ff' }} />
            <span>Buat Usulan Pengadaan Baru</span>
          </div>
        }
        open={isCreateModal}
        onCancel={() => {
          setIsCreateModal(false);
          createForm.resetFields();
        }}
        width={720}
        footer={null}
        destroyOnClose
      >
        <Divider style={{ marginTop: 0 }} />
        <Form form={createForm} layout="vertical" requiredMark="optional">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="nomorUsulan"
                label="Nomor Usulan"
                rules={[{ required: true, message: 'Nomor usulan wajib diisi' }]}
              >
                <Input
                  placeholder="USL-YYYY-XXX"
                  style={{ fontFamily: 'monospace', fontWeight: 600 }}
                  readOnly
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="tanggal"
                label="Tanggal Pengajuan"
                rules={[{ required: true, message: 'Tanggal wajib diisi' }]}
              >
                <DatePicker style={{ width: '100%' }} format="DD MMMM YYYY" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={16}>
              <Form.Item
                name="namaBarang"
                label="Nama Barang"
                rules={[{ required: true, message: 'Nama barang wajib diisi' }]}
              >
                <Input placeholder="Masukkan nama barang yang diajukan" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="unitPengaju"
                label="Unit / Jurusan Pengaju"
                rules={[{ required: true, message: 'Unit pengaju wajib diisi' }]}
              >
                <Input placeholder="contoh: Jurusan TKJ" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="spesifikasi"
            label="Spesifikasi Barang"
            rules={[{ required: true, message: 'Spesifikasi wajib diisi' }]}
          >
            <TextArea
              rows={3}
              placeholder="Tuliskan spesifikasi teknis barang secara detail"
              showCount
              maxLength={500}
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="qty"
                label="Jumlah (Qty)"
                rules={[
                  { required: true, message: 'Qty wajib diisi' },
                  { type: 'number', min: 1, message: 'Minimal 1' },
                ]}
              >
                <InputNumber
                  min={1}
                  style={{ width: '100%' }}
                  placeholder="0"
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="satuan"
                label="Satuan"
                rules={[{ required: true, message: 'Satuan wajib diisi' }]}
              >
                <Input placeholder="Unit / Buah / Set / Lembar" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="estimasiHargaPerUnit"
                label="Estimasi Harga / Unit (Rp)"
                rules={[
                  { required: true, message: 'Harga wajib diisi' },
                  { type: 'number', min: 1, message: 'Harga harus lebih dari 0' },
                ]}
              >
                <InputNumber
                  min={1}
                  style={{ width: '100%' }}
                  formatter={(value) =>
                    `Rp ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
                  }
                  parser={(value) =>
                    (value ? value.replace(/Rp\s?|[.]/g, '').replace(',', '') : '') as any
                  }
                  placeholder="0"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="alasanPengadaan"
            label="Alasan / Justifikasi Pengadaan"
            rules={[{ required: true, message: 'Alasan pengadaan wajib diisi' }]}
          >
            <TextArea
              rows={3}
              placeholder="Jelaskan latar belakang dan urgensi pengadaan barang ini"
              showCount
              maxLength={1000}
            />
          </Form.Item>
        </Form>

        <Divider />
        <div className="flex justify-end gap-2">
          <Button onClick={() => { setIsCreateModal(false); createForm.resetFields(); }}>
            Batal
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleCreate}
            loading={isLoading}
            style={{ fontWeight: 600 }}
          >
            Ajukan Usulan
          </Button>
        </div>
      </Modal>

      {/* ═══════════════════════════════════════
          MODAL: Approval
      ═══════════════════════════════════════ */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <CheckCircleOutlined style={{ color: '#52c41a' }} />
            <span>Proses Approval Pengadaan</span>
          </div>
        }
        open={isApprovalModal}
        onCancel={() => {
          setIsApprovalModal(false);
          approvalForm.resetFields();
          setSelectedRecord(null);
        }}
        width={620}
        footer={null}
        destroyOnClose
      >
        {selectedRecord && (
          <>
            <Divider style={{ marginTop: 0 }} />
            <Card
              size="small"
              style={{
                background: '#f8faff',
                borderRadius: 8,
                border: '1px solid #e6f4ff',
                marginBottom: 16,
              }}
            >
              <Descriptions column={2} size="small" title="Detail Usulan">
                <Descriptions.Item label="No. Usulan" span={2}>
                  <Text strong style={{ color: '#1677ff', fontFamily: 'monospace' }}>
                    {selectedRecord.nomorUsulan}
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label="Nama Barang" span={2}>
                  <Text strong>{selectedRecord.namaBarang}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Spesifikasi" span={2}>
                  <Text type="secondary">{selectedRecord.spesifikasi}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Qty">
                  {selectedRecord.qty} {selectedRecord.satuan}
                </Descriptions.Item>
                <Descriptions.Item label="Unit Pengaju">
                  {selectedRecord.unitPengaju}
                </Descriptions.Item>
                <Descriptions.Item label="Total Estimasi" span={2}>
                  <Text strong style={{ color: '#52c41a', fontSize: 16 }}>
                    {formatRupiah(selectedRecord.totalEstimasi)}
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label="Alasan" span={2}>
                  <Text type="secondary">{selectedRecord.alasanPengadaan}</Text>
                </Descriptions.Item>
              </Descriptions>
            </Card>

            <Form form={approvalForm} layout="vertical">
              <Form.Item
                name="keputusan"
                label="Keputusan Approval"
                rules={[{ required: true, message: 'Pilih keputusan' }]}
              >
                <Radio.Group>
                  <Radio.Button
                    value="setuju"
                    style={{ marginRight: 8, borderRadius: 6 }}
                  >
                    <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 4 }} />
                    Setuju / Disetujui
                  </Radio.Button>
                  <Radio.Button
                    value="tolak"
                    style={{ borderRadius: 6 }}
                  >
                    <CloseCircleOutlined style={{ color: '#ff4d4f', marginRight: 4 }} />
                    Tolak
                  </Radio.Button>
                </Radio.Group>
              </Form.Item>

              <Form.Item
                name="tanggalApproval"
                label="Tanggal Persetujuan"
                rules={[{ required: true, message: 'Tanggal persetujuan wajib diisi' }]}
              >
                <DatePicker style={{ width: '100%' }} format="DD MMMM YYYY" />
              </Form.Item>

              <Form.Item
                name="catatan"
                label="Catatan Approval"
              >
                <TextArea
                  rows={3}
                  placeholder="Tambahkan catatan atau keterangan keputusan approval"
                  showCount
                  maxLength={500}
                />
              </Form.Item>
            </Form>

            <Divider />
            <div className="flex justify-end gap-2">
              <Button
                onClick={() => {
                  setIsApprovalModal(false);
                  approvalForm.resetFields();
                  setSelectedRecord(null);
                }}
              >
                Batal
              </Button>
              <Button
                type="primary"
                icon={<CheckOutlined />}
                onClick={handleApproval}
                loading={isLoading}
                style={{ fontWeight: 600 }}
              >
                Simpan Keputusan
              </Button>
            </div>
          </>
        )}
      </Modal>

      {/* ═══════════════════════════════════════
          MODAL: Penerimaan Fisik
      ═══════════════════════════════════════ */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <InboxOutlined style={{ color: '#1677ff' }} />
            <span>Catat Penerimaan Fisik Barang</span>
          </div>
        }
        open={isPenerimaanModal}
        onCancel={() => {
          setIsPenerimaanModal(false);
          penerimaanForm.resetFields();
          setSelectedRecord(null);
        }}
        width={620}
        footer={null}
        destroyOnClose
      >
        {selectedRecord && (
          <>
            <Divider style={{ marginTop: 0 }} />
            <Card
              size="small"
              style={{
                background: '#f6ffed',
                borderRadius: 8,
                border: '1px solid #d9f7be',
                marginBottom: 16,
              }}
            >
              <Descriptions column={2} size="small" title="Barang yang Diterima">
                <Descriptions.Item label="No. Usulan" span={2}>
                  <Text strong style={{ color: '#1677ff', fontFamily: 'monospace' }}>
                    {selectedRecord.nomorUsulan}
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label="Barang" span={2}>
                  <Text strong>{selectedRecord.namaBarang}</Text>
                </Descriptions.Item>
                <Descriptions.Item label="Qty Disetujui">
                  <Tag color="green">
                    {selectedRecord.qty} {selectedRecord.satuan}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Unit Pengaju">
                  {selectedRecord.unitPengaju}
                </Descriptions.Item>
              </Descriptions>
            </Card>

            <Form form={penerimaanForm} layout="vertical">
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="kodePenerimaan"
                    label="Kode Penerimaan"
                    rules={[{ required: true, message: 'Kode penerimaan wajib diisi' }]}
                  >
                    <Input
                      placeholder="RCV-YYYY-XXX"
                      style={{ fontFamily: 'monospace', fontWeight: 600 }}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="tanggalTerima"
                    label="Tanggal Terima"
                    rules={[{ required: true, message: 'Tanggal terima wajib diisi' }]}
                  >
                    <DatePicker style={{ width: '100%' }} format="DD MMMM YYYY" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="qtyDiterima"
                    label="Qty Diterima"
                    rules={[
                      { required: true, message: 'Qty diterima wajib diisi' },
                      { type: 'number', min: 1, message: 'Minimal 1' },
                    ]}
                  >
                    <InputNumber
                      min={1}
                      max={selectedRecord.qty}
                      style={{ width: '100%' }}
                      addonAfter={selectedRecord.satuan}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="kondisiBarang"
                    label="Kondisi Barang"
                    rules={[{ required: true, message: 'Kondisi barang wajib dipilih' }]}
                  >
                    <Select placeholder="Pilih kondisi barang">
                      <Option value="Baik">
                        <Tag color="green">Baik</Tag>
                      </Option>
                      <Option value="Tidak Sesuai">
                        <Tag color="red">Tidak Sesuai</Tag>
                      </Option>
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="namaPenerima"
                label="Nama Penerima Barang"
                rules={[{ required: true, message: 'Nama penerima wajib diisi' }]}
              >
                <Input placeholder="Nama lengkap dan jabatan penerima" />
              </Form.Item>

              <Divider style={{ margin: '12px 0' }} />

              <Form.Item label="Daftarkan Otomatis ke Inventaris Sekolah">
                <Radio.Group
                  value={tujuanStok}
                  onChange={(e) => setTujuanStok(e.target.value)}
                  optionType="button"
                  buttonStyle="solid"
                >
                  <Radio.Button value="ASET">Aset Tetap (KIB)</Radio.Button>
                  <Radio.Button value="BHP">Stok BHP</Radio.Button>
                  <Radio.Button value="NONE">Catat Saja</Radio.Button>
                </Radio.Group>
              </Form.Item>

              {tujuanStok === 'ASET' && (
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      name="kategoriId"
                      label="Kategori Aset"
                      rules={[{ required: true, message: 'Pilih kategori aset' }]}
                    >
                      <Select
                        placeholder="Pilih kategori..."
                        options={kategoriList.map((k) => ({ label: k.nama, value: k.id }))}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      name="ruanganId"
                      label="Ruangan Penempatan"
                      rules={[{ required: true, message: 'Pilih ruangan' }]}
                    >
                      <Select
                        placeholder="Pilih ruangan..."
                        options={ruanganList.map((r) => ({ label: r.nama, value: r.id }))}
                      />
                    </Form.Item>
                  </Col>
                </Row>
              )}

              {tujuanStok === 'BHP' && (
                <Form.Item
                  name="satuanId"
                  label="Satuan Barang BHP"
                  rules={[{ required: true, message: 'Pilih satuan BHP' }]}
                >
                  <Select
                    placeholder="Pilih satuan..."
                    options={satuanList.map((s) => ({ label: s.nama, value: s.id }))}
                  />
                </Form.Item>
              )}

              <Form.Item
                name="catatanPenerimaan"
                label="Catatan Penerimaan"
              >
                <TextArea
                  rows={3}
                  placeholder="Catatan kondisi, kelengkapan, atau keterangan lain saat penerimaan"
                  showCount
                  maxLength={500}
                />
              </Form.Item>
            </Form>

            <Divider />
            <div className="flex justify-end gap-2">
              <Button
                onClick={() => {
                  setIsPenerimaanModal(false);
                  penerimaanForm.resetFields();
                  setSelectedRecord(null);
                }}
              >
                Batal
              </Button>
              <Button
                type="primary"
                icon={<InboxOutlined />}
                onClick={handlePenerimaan}
                loading={isLoading}
                style={{ fontWeight: 600 }}
              >
                Simpan Penerimaan
              </Button>
            </div>
          </>
        )}
      </Modal>

      {/* ═══════════════════════════════════════
          MODAL: Detail
      ═══════════════════════════════════════ */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <EyeOutlined style={{ color: '#1677ff' }} />
            <span>Detail Usulan Pengadaan</span>
          </div>
        }
        open={isDetailModal}
        onCancel={() => {
          setIsDetailModal(false);
          setSelectedRecord(null);
        }}
        width={680}
        footer={
          <Button onClick={() => { setIsDetailModal(false); setSelectedRecord(null); }}>
            Tutup
          </Button>
        }
        destroyOnClose
      >
        {selectedRecord && (
          <>
            <Divider style={{ marginTop: 0 }} />

            {/* Status Banner */}
            <div
              className="rounded-lg p-3 mb-4 flex items-center gap-3"
              style={{
                background:
                  selectedRecord.status === 'Pending'
                    ? '#fff7e6'
                    : selectedRecord.status === 'Disetujui'
                    ? '#f6ffed'
                    : selectedRecord.status === 'Ditolak'
                    ? '#fff2f0'
                    : '#e6f4ff',
                border: `1px solid ${
                  selectedRecord.status === 'Pending'
                    ? '#ffd591'
                    : selectedRecord.status === 'Disetujui'
                    ? '#b7eb8f'
                    : selectedRecord.status === 'Ditolak'
                    ? '#ffccc7'
                    : '#91caff'
                }`,
              }}
            >
              <Tag
                color={STATUS_COLOR[selectedRecord.status]}
                icon={STATUS_ICON[selectedRecord.status]}
                style={{ fontWeight: 700, fontSize: 13, padding: '4px 12px' }}
              >
                {selectedRecord.status}
              </Tag>
              <Text strong style={{ fontSize: 15 }}>
                {selectedRecord.nomorUsulan}
              </Text>
            </div>

            <Descriptions
              bordered
              column={2}
              size="small"
              style={{ borderRadius: 8 }}
              labelStyle={{ fontWeight: 600, background: '#f8fafc', width: 160 }}
            >
              <Descriptions.Item label="Nama Barang" span={2}>
                <Text strong>{selectedRecord.namaBarang}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Spesifikasi" span={2}>
                {selectedRecord.spesifikasi}
              </Descriptions.Item>
              <Descriptions.Item label="Tanggal Pengajuan">
                {dayjs(selectedRecord.tanggal).format('DD MMMM YYYY')}
              </Descriptions.Item>
              <Descriptions.Item label="Unit Pengaju">
                {selectedRecord.unitPengaju}
              </Descriptions.Item>
              <Descriptions.Item label="Jumlah">
                {selectedRecord.qty} {selectedRecord.satuan}
              </Descriptions.Item>
              <Descriptions.Item label="Harga / Unit">
                {formatRupiah(selectedRecord.estimasiHargaPerUnit)}
              </Descriptions.Item>
              <Descriptions.Item label="Total Estimasi" span={2}>
                <Text strong style={{ color: '#52c41a', fontSize: 15 }}>
                  {formatRupiah(selectedRecord.totalEstimasi)}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Alasan Pengadaan" span={2}>
                <Text type="secondary">{selectedRecord.alasanPengadaan}</Text>
              </Descriptions.Item>

              {(selectedRecord.status === 'Disetujui' ||
                selectedRecord.status === 'Ditolak' ||
                selectedRecord.status === 'Penerimaan') && (
                <>
                  <Descriptions.Item label="Tgl. Approval">
                    {selectedRecord.tanggalApproval
                      ? dayjs(selectedRecord.tanggalApproval).format('DD MMMM YYYY')
                      : '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Catatan Approval">
                    {selectedRecord.catatanApproval || '-'}
                  </Descriptions.Item>
                </>
              )}

              {selectedRecord.status === 'Penerimaan' && (
                <>
                  <Descriptions.Item label="Kode Penerimaan" span={2}>
                    <Text strong style={{ fontFamily: 'monospace', color: '#1677ff' }}>
                      {selectedRecord.kodePenerimaan}
                    </Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="Tgl. Terima">
                    {selectedRecord.tanggalTerima
                      ? dayjs(selectedRecord.tanggalTerima).format('DD MMMM YYYY')
                      : '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Qty Diterima">
                    {selectedRecord.qtyDiterima} {selectedRecord.satuan}
                  </Descriptions.Item>
                  <Descriptions.Item label="Kondisi Barang">
                    <Tag color={selectedRecord.kondisiBarang === 'Baik' ? 'green' : 'red'}>
                      {selectedRecord.kondisiBarang}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Nama Penerima">
                    {selectedRecord.namaPenerima}
                  </Descriptions.Item>
                  <Descriptions.Item label="Catatan Penerimaan" span={2}>
                    <Text type="secondary">{selectedRecord.catatanPenerimaan}</Text>
                  </Descriptions.Item>
                </>
              )}
            </Descriptions>
          </>
        )}
      </Modal>

      {/* ═══════════════════════════════════════
          MODAL: AI Scan Nota Belanja
      ═══════════════════════════════════════ */}
      <ScanNotaAiModal
        open={isScanAiOpen}
        onClose={() => setIsScanAiOpen(false)}
        targetModule="PENGADAAN"
        onApply={handleApplyAiScan}
      />

      <BeritaAcaraPengadaanModal
        open={isPrintModalOpen}
        onClose={() => {
          setIsPrintModalOpen(false);
          setPrintData(null);
        }}
        data={printData}
      />
    </div>
  );
};

export default PengadaanPage;
