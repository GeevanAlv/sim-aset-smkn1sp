import React, { useEffect, useState } from 'react';
import api from '../../api';
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Tag,
  Progress,
  Typography,
  Button,
  Space,
  Divider,
  notification,
} from 'antd';
import {
  DashboardOutlined,
  AppstoreOutlined,
  InboxOutlined,
  ToolOutlined,
  AlertOutlined,
  DownloadOutlined,
  RiseOutlined,
  FallOutlined,
  DollarOutlined,
  CalendarOutlined,
  FilePdfOutlined,
  FileExcelOutlined,
  PieChartOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import OfficialReportModal from '../../components/Report/OfficialReportModal';
import { exportDashboardSummaryToExcel, type AsetExportRow } from '../../utils/exportExcel';

const { Title, Text } = Typography;

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
interface DashboardStats {
  totalNilaiAset: number;
  totalUnit: number;
  bhpLowStock: number;
  asetPerbaikan: number;
}

interface AsetKondisi {
  baik: number;
  rusakRingan: number;
  rusakBerat: number;
}

interface ChartItem {
  name: string;
  count: number;
  totalNilai?: number;
}

interface ActivityRecord {
  key: string;
  tanggal: string;
  kodeAset: string;
  namaAset: string;
  jenis: string;
  status: string;
  petugas: string;
}

// ─────────────────────────────────────────────
// Table columns definition
// ─────────────────────────────────────────────
const activityColumns: ColumnsType<ActivityRecord> = [
  {
    title: 'Tanggal',
    dataIndex: 'tanggal',
    key: 'tanggal',
    width: 130,
    render: (val: string) => (
      <Space>
        <CalendarOutlined style={{ color: '#6b7280' }} />
        <Text style={{ fontSize: 13 }}>{val}</Text>
      </Space>
    ),
  },
  {
    title: 'Kode Aset',
    dataIndex: 'kodeAset',
    key: 'kodeAset',
    width: 140,
    render: (val: string) => (
      <Text code style={{ fontSize: 12 }}>
        {val}
      </Text>
    ),
  },
  {
    title: 'Nama Aset',
    dataIndex: 'namaAset',
    key: 'namaAset',
  },
  {
    title: 'Jenis Transaksi',
    dataIndex: 'jenis',
    key: 'jenis',
    width: 160,
    render: (val: string) => {
      const colorMap: Record<string, string> = {
        Pengadaan: 'green',
        Peminjaman: 'blue',
        Pengembalian: 'cyan',
        Perbaikan: 'orange',
        Penghapusan: 'red',
      };
      return <Tag color={colorMap[val] ?? 'default'}>{val}</Tag>;
    },
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    width: 140,
    render: (val: string) => {
      const colorMap: Record<string, string> = {
        Selesai: 'success',
        Proses: 'processing',
        Pending: 'warning',
        Batal: 'error',
      };
      return <Tag color={colorMap[val] ?? 'default'}>{val}</Tag>;
    },
  },
  {
    title: 'Petugas',
    dataIndex: 'petugas',
    key: 'petugas',
    width: 150,
  },
];

// ─────────────────────────────────────────────
// Helper – card style
// ─────────────────────────────────────────────
const cardStyle: React.CSSProperties = {
  borderRadius: 12,
  border: '1px solid #e4e4e7',
  height: '100%',
};

// ─────────────────────────────────────────────
// Stat card config
// ─────────────────────────────────────────────
interface StatCardConfig {
  title: string;
  valueKey: keyof DashboardStats;
  icon: React.ReactNode;
  iconBg: string;
  prefix?: React.ReactNode;
  suffix?: string;
  formatter?: (val: number) => string;
  trend?: 'up' | 'down' | 'none';
  precision?: number;
}

const statCards: StatCardConfig[] = [
  {
    title: 'Total Nilai Aset',
    valueKey: 'totalNilaiAset',
    icon: <DollarOutlined style={{ fontSize: 18, color: '#52525b' }} />,
    iconBg: '#f4f4f5',
    prefix: 'Rp',
    formatter: (v) =>
      v.toLocaleString('id-ID', { minimumFractionDigits: 0 }),
    trend: 'up',
    precision: 0,
  },
  {
    title: 'Total Unit Aset',
    valueKey: 'totalUnit',
    icon: <AppstoreOutlined style={{ fontSize: 18, color: '#52525b' }} />,
    iconBg: '#f4f4f5',
    suffix: 'unit',
    trend: 'up',
    precision: 0,
  },
  {
    title: 'BHP Stok Rendah',
    valueKey: 'bhpLowStock',
    icon: <InboxOutlined style={{ fontSize: 18, color: '#d97706' }} />,
    iconBg: '#fef3c7',
    suffix: 'item',
    trend: 'down',
    precision: 0,
  },
  {
    title: 'Aset dalam Perbaikan',
    valueKey: 'asetPerbaikan',
    icon: <ToolOutlined style={{ fontSize: 18, color: '#dc2626' }} />,
    iconBg: '#fee2e2',
    suffix: 'unit',
    trend: 'none',
    precision: 0,
  },
];

// ─────────────────────────────────────────────
// Dashboard component
// ─────────────────────────────────────────────
const Dashboard: React.FC = () => {
  // ── State ──────────────────────────────────
  const [stats, setStats] = useState<DashboardStats>({
    totalNilaiAset: 0,
    totalUnit: 0,
    bhpLowStock: 0,
    asetPerbaikan: 0,
  });

  const [kondisi, setKondisi] = useState<AsetKondisi>({
    baik: 0,
    rusakRingan: 0,
    rusakBerat: 0,
  });

  const [chartKategori, setChartKategori] = useState<ChartItem[]>([]);
  const [chartRuangan, setChartRuangan] = useState<ChartItem[]>([]);
  const [recentActivity, setRecentActivity] = useState<ActivityRecord[]>([]);
  const [loadingStats, setLoadingStats] = useState<boolean>(false);
  const [loadingActivity, setLoadingActivity] = useState<boolean>(false);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);
  const [exportingExcel, setExportingExcel] = useState<boolean>(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [assetListForReport, setAssetListForReport] = useState<AsetExportRow[]>([]);

  // ── Data Fetching ──────────────────────────
  const fetchDashboardStats = async () => {
    setLoadingStats(true);
    try {
      const response = await api.get('/api/dashboard/stats');
      if (response.data) {
        if (response.data.stats) setStats(response.data.stats);
        if (response.data.kondisi) setKondisi(response.data.kondisi);
        if (response.data.recentActivity) setRecentActivity(response.data.recentActivity);
        if (response.data.chartKategori) setChartKategori(response.data.chartKategori);
        if (response.data.chartRuangan) setChartRuangan(response.data.chartRuangan);
      }
    } catch (error) {
      notification.error({
        message: 'Gagal Memuat Data',
        description: 'Tidak dapat memuat statistik dashboard. Pastikan backend aktif.',
        placement: 'topRight',
      });
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchRecentActivity = async () => {
    // Handled in fetchDashboardStats
  };

  useEffect(() => {
    fetchDashboardStats();
    fetchRecentActivity();
  }, []);

  // ── Export Handlers ────────────────────────
  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const res = await api.get('/api/aset-tetap');
      const mapped: AsetExportRow[] = (res.data || []).map((a: any) => ({
        kodeBarang: a.kode,
        namaAset: a.nama,
        kategoriNama: a.kategori?.nama || '-',
        ruanganNama: a.ruangan?.nama || '-',
        tanggalPengadaan: a.tglPengadaan,
        harga: a.harga || 0,
        kondisi: a.kondisi || 'Baik',
        sumberDana: 'BOS / APBD',
      }));
      setAssetListForReport(mapped);
      setIsReportModalOpen(true);
    } catch (error) {
      notification.error({
        message: 'Ekspor Gagal',
        description: 'Gagal mengambil data aset untuk laporan KIB.',
        placement: 'topRight',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      exportDashboardSummaryToExcel(stats, kondisi, recentActivity);
      notification.success({
        message: 'Ekspor Excel Berhasil',
        description: 'File rekapitulasi eksekutif (.xlsx) berhasil diunduh.',
        placement: 'topRight',
      });
    } catch (error) {
      notification.error({
        message: 'Ekspor Gagal',
        description: 'Gagal mengekspor laporan Excel.',
        placement: 'topRight',
      });
    } finally {
      setExportingExcel(false);
    }
  };

  // ── Derived values ─────────────────────────
  const totalKondisi = kondisi.baik + kondisi.rusakRingan + kondisi.rusakBerat;
  const pctBaik =
    totalKondisi > 0 ? Math.round((kondisi.baik / totalKondisi) * 100) : 0;
  const pctRusakRingan =
    totalKondisi > 0
      ? Math.round((kondisi.rusakRingan / totalKondisi) * 100)
      : 0;
  const pctRusakBerat =
    totalKondisi > 0
      ? Math.round((kondisi.rusakBerat / totalKondisi) * 100)
      : 0;

  // ── Render ─────────────────────────────────
  return (
    <div>
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <Title level={4} style={{ margin: 0, color: '#0f172a', fontWeight: 700, letterSpacing: '-0.02em' }}>
            Ringkasan Inventaris
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Ikhtisar aset, kondisi, dan aktivitas terbaru SMKN 1 Simpang Pematang
          </Text>
        </div>

        {/* Export buttons */}
        <Space wrap size={10}>
          <Button
            icon={<FilePdfOutlined />}
            loading={exportingPdf}
            onClick={handleExportPdf}
            style={{ borderRadius: 9 }}
          >
            Laporan KIB
          </Button>
          <Button
            type="primary"
            icon={<FileExcelOutlined />}
            loading={exportingExcel}
            onClick={handleExportExcel}
            style={{ borderRadius: 9 }}
          >
            Ekspor Excel
          </Button>
        </Space>
      </div>

      {/* ── Stat Cards ── */}
      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        {statCards.map((cfg) => (
          <Col key={cfg.valueKey} xs={24} sm={12} xl={6}>
            <Card className="stat-card" style={cardStyle} loading={loadingStats} bodyStyle={{ padding: '20px 22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <Text style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>
                  {cfg.title}
                </Text>
                <div
                  style={{
                    backgroundColor: cfg.iconBg,
                    borderRadius: 10,
                    width: 36,
                    height: 36,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {cfg.icon}
                </div>
              </div>

              <Statistic
                value={
                  cfg.formatter
                    ? cfg.formatter(stats[cfg.valueKey])
                    : stats[cfg.valueKey]
                }
                suffix={
                  cfg.suffix ? (
                    <Text style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500, marginLeft: 4 }}>
                      {cfg.suffix}
                    </Text>
                  ) : undefined
                }
                prefix={
                  cfg.prefix ? (
                    <Text style={{ fontSize: 14, color: '#64748b', fontWeight: 600, marginRight: 4 }}>
                      {cfg.prefix}
                    </Text>
                  ) : undefined
                }
                valueStyle={{ fontSize: 24, fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em' }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      {/* ── Visual Analytics Charts Row ── */}
      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        {/* Chart Kategori Aset (Donut Chart) */}
        <Col xs={24} lg={12}>
          <Card
            style={cardStyle}
            bodyStyle={{ padding: '20px 24px' }}
            title="Proporsi Aset per Kategori"
          >
            {chartKategori.length > 0 ? (
              <div style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartKategori}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={4}
                    >
                      {chartKategori.map((_, index) => {
                        const COLORS = ['#1e3a8a', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
                        return <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />;
                      })}
                    </Pie>
                    <RechartsTooltip
                      formatter={(val: any, name: any, item: any) => [
                        `${val} unit (Rp ${(item?.payload?.totalNilai || 0).toLocaleString('id-ID')})`,
                        name,
                      ]}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Text type="secondary">Belum ada data kategori aset</Text>
              </div>
            )}
          </Card>
        </Col>

        {/* Chart Aset per Ruangan (Bar Chart) */}
        <Col xs={24} lg={12}>
          <Card
            style={cardStyle}
            bodyStyle={{ padding: '20px 24px' }}
            title="Distribusi Aset per Ruangan"
          >
            {chartRuangan.length > 0 ? (
              <div style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartRuangan} margin={{ top: 10, right: 20, left: -10, bottom: 20 }}>
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11 }}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <RechartsTooltip formatter={(val: any) => [`${val} unit`, 'Jumlah Aset']} />
                    <Bar dataKey="count" fill="#1e3a8a" radius={[8, 8, 0, 0]} barSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Text type="secondary">Belum ada data penempatan ruangan</Text>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* ── Main Content Row ── */}
      <Row gutter={[20, 20]}>
        {/* ── Recent Activity Table ── */}
        <Col xs={24} xl={16}>
          <Card
            style={cardStyle}
            bodyStyle={{ padding: '16px 24px 20px' }}
            title="Aktivitas Transaksi Terbaru"
          >
            <Table<ActivityRecord>
              columns={activityColumns}
              dataSource={recentActivity}
              loading={loadingActivity}
              pagination={false}
              size="small"
              scroll={{ x: 700 }}
              locale={{
                emptyText: (
                  <div className="py-10 text-center">
                    <AlertOutlined
                      style={{ fontSize: 32, color: '#cbd5e1', display: 'block', marginBottom: 8 }}
                    />
                    <Text type="secondary">Belum ada aktivitas transaksi</Text>
                  </div>
                ),
              }}
            />
          </Card>
        </Col>

        {/* ── Right Panel (Unified Status Card) ── */}
        <Col xs={24} xl={8}>
          <Card
            style={cardStyle}
            bodyStyle={{ padding: '20px 24px' }}
            title="Kondisi & Status Aset"
          >
            {/* Baik */}
            <div style={{ marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: 500, color: '#0f172a' }}>Baik</Text>
                <Text style={{ fontSize: 13, color: '#64748b' }}>
                  {kondisi.baik} unit ({pctBaik}%)
                </Text>
              </div>
              <Progress
                percent={pctBaik}
                strokeColor="#10b981"
                trailColor="#f1f5f9"
                showInfo={false}
                strokeWidth={8}
              />
            </div>

            {/* Rusak Ringan */}
            <div style={{ marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: 500, color: '#0f172a' }}>Rusak Ringan</Text>
                <Text style={{ fontSize: 13, color: '#64748b' }}>
                  {kondisi.rusakRingan} unit ({pctRusakRingan}%)
                </Text>
              </div>
              <Progress
                percent={pctRusakRingan}
                strokeColor="#f59e0b"
                trailColor="#f1f5f9"
                showInfo={false}
                strokeWidth={8}
              />
            </div>

            {/* Rusak Berat */}
            <div style={{ marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: 500, color: '#0f172a' }}>Rusak Berat</Text>
                <Text style={{ fontSize: 13, color: '#64748b' }}>
                  {kondisi.rusakBerat} unit ({pctRusakBerat}%)
                </Text>
              </div>
              <Progress
                percent={pctRusakBerat}
                strokeColor="#ef4444"
                trailColor="#f1f5f9"
                showInfo={false}
                strokeWidth={8}
              />
            </div>

            <Divider style={{ margin: '18px 0' }} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text type="secondary" style={{ fontSize: 13 }}>Total tercatat</Text>
                <Text strong style={{ fontSize: 13, color: '#0f172a' }}>{totalKondisi} unit</Text>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text type="secondary" style={{ fontSize: 13 }}>BHP stok rendah</Text>
                <Tag color={stats.bhpLowStock > 0 ? 'warning' : 'default'} style={{ margin: 0 }}>
                  {stats.bhpLowStock} item
                </Tag>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text type="secondary" style={{ fontSize: 13 }}>Dalam perbaikan</Text>
                <Tag color={stats.asetPerbaikan > 0 ? 'error' : 'default'} style={{ margin: 0 }}>
                  {stats.asetPerbaikan} unit
                </Tag>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* ── Modal Laporan Resmi KIB Sekolah ── */}
      <OfficialReportModal
        open={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        data={assetListForReport}
        filterTitle="Seluruh Inventaris Aset Sekolah"
      />
    </div>
  );
};

export default Dashboard;
