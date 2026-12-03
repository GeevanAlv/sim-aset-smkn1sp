/**
 * @file Utilisasi.tsx
 * @description Halaman Utilisasi & Peminjaman Aset — SIM Aset SMK Negeri 1 Simpang Pematang
 *
 * Features:
 *  - Tab Peminjaman Aktif & Riwayat Peminjaman
 *  - Modal Pinjam Aset (form lengkap)
 *  - Modal Konfirmasi Pengembalian
 *  - Summary cards: Total Dipinjam, Terlambat, Dikembalikan Hari Ini
 *  - Search, filter status, dan filter rentang tanggal
 */

import React, { useCallback, useEffect, useState } from "react";
import api from "../../api";
import { useIsMobile } from "../../hooks/useIsMobile";
import {
  Badge,
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  message,
  Modal,
  Row,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  Tabs,
  Tooltip,
  Typography,
  Upload,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import type { RangePickerProps } from "antd/es/date-picker";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  ScanOutlined,
  UploadOutlined,
  WarningOutlined,
  PrinterOutlined,
} from "@ant-design/icons";
import dayjs, { Dayjs } from "dayjs";
import QRScannerModal from "../../components/QR/QRScannerModal";
import BuktiPeminjamanModal, { type PeminjamanPrintData } from "../../components/Report/BuktiPeminjamanModal";

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { TextArea } = Input;
const { Option } = Select;

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type StatusPinjam = "Dipinjam" | "Terlambat" | "Selesai";

interface AsetOption {
  id: string;
  kodeAset: string;
  namaAset: string;
}

interface RecordPinjam {
  key: string;
  noTransaksi: string;
  peminjam: string;
  jabatanUnit: string;
  namaAset: string;
  kodeAset: string;
  tanggalPinjam: string;
  estimasiKembali: string;
  tujuan: string;
  status: StatusPinjam;
  tanggalKembaliAktual?: string;
  kondisiFisik?: string;
  catatan?: string;
}

interface PinjamFormValues {
  asetId: string;
  namaPeminjam: string;
  jabatanUnit: string;
  noHp: string;
  tujuan: string;
  tanggalPinjam: Dayjs;
  estimasiKembali: Dayjs;
  catatan?: string;
}

interface KembaliFormValues {
  tanggalKembaliAktual: Dayjs;
  kondisiFisik: string;
  catatanPengembalian?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const statusConfig: Record<
  StatusPinjam,
  { color: string; label: string; antStatus: "processing" | "error" | "success" }
> = {
  Dipinjam: { color: "orange", label: "Dipinjam", antStatus: "processing" },
  Terlambat: { color: "red", label: "Terlambat", antStatus: "error" },
  Selesai: { color: "green", label: "Selesai", antStatus: "success" },
};

const generateNoTransaksi = () => {
  const now = dayjs();
  return `TRX-${now.format("YYYYMMDD")}-${Math.floor(1000 + Math.random() * 9000)}`;
};

// ─────────────────────────────────────────────────────────────────────────────
// Dummy seed data (replace with API)
// ─────────────────────────────────────────────────────────────────────────────

const DUMMY_AKTIF: RecordPinjam[] = [
  {
    key: "1",
    noTransaksi: "TRX-20241010-1021",
    peminjam: "Budi Santoso",
    jabatanUnit: "Guru TKJ",
    namaAset: "Laptop Dell Latitude",
    kodeAset: "AST-001",
    tanggalPinjam: "2024-10-10",
    estimasiKembali: "2024-10-17",
    tujuan: "Keperluan mengajar praktik jaringan",
    status: "Dipinjam",
  },
  {
    key: "2",
    noTransaksi: "TRX-20241005-2033",
    peminjam: "Siti Rahayu",
    jabatanUnit: "Staf Tata Usaha",
    namaAset: "Proyektor Epson EB-X41",
    kodeAset: "AST-014",
    tanggalPinjam: "2024-10-05",
    estimasiKembali: "2024-10-08",
    tujuan: "Presentasi rapat dewan guru",
    status: "Terlambat",
  },
  {
    key: "3",
    noTransaksi: "TRX-20241012-3045",
    peminjam: "Ahmad Fauzi",
    jabatanUnit: "Kepala Bengkel",
    namaAset: "Kamera DSLR Canon EOS",
    kodeAset: "AST-022",
    tanggalPinjam: "2024-10-12",
    estimasiKembali: "2024-10-19",
    tujuan: "Dokumentasi kegiatan prakerin",
    status: "Dipinjam",
  },
];

const DUMMY_RIWAYAT: RecordPinjam[] = [
  {
    key: "r1",
    noTransaksi: "TRX-20240915-0011",
    peminjam: "Dewi Lestari",
    jabatanUnit: "Guru Akuntansi",
    namaAset: "Laptop HP EliteBook",
    kodeAset: "AST-003",
    tanggalPinjam: "2024-09-15",
    estimasiKembali: "2024-09-22",
    tujuan: "Penginputan nilai siswa akhir semester",
    status: "Selesai",
    tanggalKembaliAktual: "2024-09-21",
    kondisiFisik: "Baik",
  },
  {
    key: "r2",
    noTransaksi: "TRX-20240920-0022",
    peminjam: "Hendra Gunawan",
    jabatanUnit: "Guru Olahraga",
    namaAset: "Sound System Portable",
    kodeAset: "AST-031",
    tanggalPinjam: "2024-09-20",
    estimasiKembali: "2024-09-27",
    tujuan: "Kegiatan senam pagi bersama",
    status: "Selesai",
    tanggalKembaliAktual: "2024-09-28",
    kondisiFisik: "Rusak Ringan",
  },
];

const DUMMY_ASET_LIST: AsetOption[] = [
  { id: "a1", kodeAset: "AST-001", namaAset: "Laptop Dell Latitude" },
  { id: "a2", kodeAset: "AST-003", namaAset: "Laptop HP EliteBook" },
  { id: "a3", kodeAset: "AST-007", namaAset: "Printer Canon LBP6030" },
  { id: "a4", kodeAset: "AST-014", namaAset: "Proyektor Epson EB-X41" },
  { id: "a5", kodeAset: "AST-022", namaAset: "Kamera DSLR Canon EOS" },
  { id: "a6", kodeAset: "AST-031", namaAset: "Sound System Portable" },
  { id: "a7", kodeAset: "AST-045", namaAset: "Tablet Samsung Galaxy Tab A8" },
  { id: "a8", kodeAset: "AST-052", namaAset: "UPS APC 1000VA" },
];

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────

const Utilisasi: React.FC = () => {
  const isMobile = useIsMobile(640);
  // ── State ──────────────────────────────────────────────────────────────────
  const [dataPinjam, setDataPinjam] = useState<RecordPinjam[]>([]);
  const [dataRiwayat, setDataRiwayat] = useState<RecordPinjam[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPinjamModal, setIsPinjamModal] = useState(false);
  const [isKembaliModal, setIsKembaliModal] = useState(false);
  const [isDetailModal, setIsDetailModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<RecordPinjam | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printData, setPrintData] = useState<PeminjamanPrintData | null>(null);
  const [asetList, setAsetList] = useState<AsetOption[]>([]);
  const [searchText, setSearchText] = useState("");
  const [filterStatus, setFilterStatus] = useState<StatusPinjam | "">("");
  const [filterDateRange, setFilterDateRange] = useState<[Dayjs | null, Dayjs | null]>([null, null]);
  const [activeTab, setActiveTab] = useState("aktif");
  const [isScanModalVisible, setIsScanModalVisible] = useState(false);

  const [pinjamForm] = Form.useForm<PinjamFormValues>();
  const [kembaliForm] = Form.useForm<KembaliFormValues>();

  const openPrintModal = (record: RecordPinjam) => {
    setPrintData({
      noTransaksi: record.noTransaksi,
      peminjam: record.peminjam,
      jabatanUnit: record.jabatanUnit,
      kodeAset: record.kodeAset,
      namaAset: record.namaAset,
      tanggalPinjam: record.tanggalPinjam,
      estimasiKembali: record.estimasiKembali,
      tujuan: record.tujuan,
      catatan: record.catatan,
      kondisiAwal: record.kondisiFisik || 'Baik',
    });
    setIsPrintModalOpen(true);
  };

  const handleScanAset = (asset: any) => {
    setIsScanModalVisible(false);
    pinjamForm.setFieldsValue({ asetId: String(asset.id) });
    message.success(`Aset "${asset.nama}" (${asset.kode}) berhasil dipilih!`);
  };

  // ── Data Fetching ──────────────────────────────────────────────────────────

  const fetchPeminjaman = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/peminjaman');
      const all: RecordPinjam[] = (res.data || []).map((p: any) => {
        const rawTujuan = p.tujuan || '';
        const parenMatch = rawTujuan.match(/\(([^)]+)\)\s*$/);
        const extractedJabatan = p.jabatanUnit || (parenMatch ? parenMatch[1].trim() : 'Staff / Guru');
        const cleanTujuan = !p.jabatanUnit && parenMatch
          ? rawTujuan.replace(/\s*\([^)]+\)\s*$/, '').trim()
          : rawTujuan;

        return {
          key: String(p.id),
          noTransaksi: p.noTransaksi,
          peminjam: p.peminjam,
          jabatanUnit: extractedJabatan,
          namaAset: p.aset?.nama || '-',
          kodeAset: p.aset?.kode || '-',
          tanggalPinjam: p.waktuPinjam ? dayjs(p.waktuPinjam).format("YYYY-MM-DD") : '-',
          estimasiKembali: p.waktuKembali ? dayjs(p.waktuKembali).format("YYYY-MM-DD") : '-',
          tujuan: cleanTujuan || '-',
          status: (p.status as StatusPinjam) || 'Dipinjam',
          tanggalKembaliAktual: p.status === 'Selesai' && p.updatedAt ? dayjs(p.updatedAt).format("YYYY-MM-DD") : undefined,
          kondisiFisik: p.kondisiKembali || 'Baik',
          catatan: p.catatan,
        };
      });

      setDataPinjam(all.filter((item) => item.status !== 'Selesai'));
      setDataRiwayat(all.filter((item) => item.status === 'Selesai'));
    } catch (err) {
      message.error("Gagal memuat data peminjaman.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchAsetList = useCallback(async () => {
    try {
      const res = await api.get('/api/aset-tetap');
      setAsetList(
        (res.data || []).map((a: any) => ({
          id: String(a.id),
          kodeAset: a.kode,
          namaAset: a.nama,
        }))
      );
    } catch (err) {
      message.error("Gagal memuat daftar aset.");
    }
  }, []);

  useEffect(() => {
    fetchPeminjaman();
    fetchAsetList();
  }, [fetchPeminjaman, fetchAsetList]);

  // ── Summary Metrics ────────────────────────────────────────────────────────

  const totalDipinjam = dataPinjam.filter((d) => d.status === "Dipinjam").length;
  const totalTerlambat = dataPinjam.filter((d) => d.status === "Terlambat").length;
  const today = dayjs().format("YYYY-MM-DD");
  const dikembalikanHariIni = dataRiwayat.filter(
    (d) => d.tanggalKembaliAktual === today
  ).length;

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handlePinjam = async (values: PinjamFormValues) => {
    try {
      setIsLoading(true);
      await api.post('/api/peminjaman', {
        peminjam: values.namaPeminjam,
        jabatanUnit: values.jabatanUnit,
        asetId: Number(values.asetId),
        waktuPinjam: values.tanggalPinjam.toISOString(),
        waktuKembali: values.estimasiKembali.toISOString(),
        tujuan: values.tujuan,
      });

      message.success("Peminjaman aset berhasil dicatat.");
      setIsPinjamModal(false);
      pinjamForm.resetFields();
      fetchPeminjaman();
    } catch (err) {
      message.error("Gagal mencatat peminjaman.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKembali = async (values: KembaliFormValues) => {
    if (!selectedRecord) return;
    try {
      setIsLoading(true);
      await api.put(`/api/peminjaman/${selectedRecord.key}/kembali`, {
        kondisiKembali: values.kondisiFisik,
        catatan: values.catatanPengembalian,
      });

      message.success("Pengembalian aset berhasil dikonfirmasi.");
      setIsKembaliModal(false);
      setSelectedRecord(null);
      kembaliForm.resetFields();
      fetchPeminjaman();
    } catch (err) {
      message.error("Gagal mengkonfirmasi pengembalian.");
    } finally {
      setIsLoading(false);
    }
  };

  const openKembaliModal = (record: RecordPinjam) => {
    setSelectedRecord(record);
    kembaliForm.setFieldsValue({ tanggalKembaliAktual: dayjs() });
    setIsKembaliModal(true);
  };

  const openDetailModal = (record: RecordPinjam) => {
    setSelectedRecord(record);
    setIsDetailModal(true);
  };

  // ── Filtering Logic ────────────────────────────────────────────────────────

  const applyFilters = (data: RecordPinjam[]) => {
    return data.filter((row) => {
      const matchSearch =
        !searchText ||
        row.peminjam.toLowerCase().includes(searchText.toLowerCase()) ||
        row.namaAset.toLowerCase().includes(searchText.toLowerCase()) ||
        row.kodeAset.toLowerCase().includes(searchText.toLowerCase()) ||
        row.noTransaksi.toLowerCase().includes(searchText.toLowerCase());

      const matchStatus = !filterStatus || row.status === filterStatus;

      const [start, end] = filterDateRange;
      const pinjamDate = dayjs(row.tanggalPinjam);
      const matchDate =
        (!start || pinjamDate.isSame(start, "day") || pinjamDate.isAfter(start, "day")) &&
        (!end || pinjamDate.isSame(end, "day") || pinjamDate.isBefore(end, "day"));

      return matchSearch && matchStatus && matchDate;
    });
  };

  const filteredAktif = applyFilters(dataPinjam);
  const filteredRiwayat = applyFilters(dataRiwayat);

  // ── Columns ────────────────────────────────────────────────────────────────

  const baseColumns: ColumnsType<RecordPinjam> = [
    {
      title: "No",
      key: "no",
      width: 52,
      align: "center",
      render: (_: unknown, __: RecordPinjam, index: number) => (
        <Text type="secondary" style={{ fontSize: 13 }}>
          {index + 1}
        </Text>
      ),
    },
    {
      title: "No Transaksi",
      dataIndex: "noTransaksi",
      key: "noTransaksi",
      width: 160,
      render: (val: string) => (
        <Text code style={{ fontSize: 12 }}>
          {val}
        </Text>
      ),
    },
    {
      title: "Peminjam",
      key: "peminjam",
      render: (_: unknown, r: RecordPinjam) => (
        <div>
          <Text strong style={{ display: "block", fontSize: 13 }}>
            {r.peminjam}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.jabatanUnit}
          </Text>
        </div>
      ),
    },
    {
      title: "Nama Aset",
      key: "namaAset",
      render: (_: unknown, r: RecordPinjam) => (
        <div>
          <Text strong style={{ display: "block", fontSize: 13 }}>
            {r.namaAset}
          </Text>
          <Tag color="blue" style={{ fontSize: 11, marginTop: 2 }}>
            {r.kodeAset}
          </Tag>
        </div>
      ),
    },
    {
      title: "Tgl Pinjam",
      dataIndex: "tanggalPinjam",
      key: "tanggalPinjam",
      width: 115,
      render: (val: string) => (
        <Text style={{ fontSize: 13 }}>{dayjs(val).format("DD MMM YYYY")}</Text>
      ),
    },
    {
      title: "Est. Kembali",
      dataIndex: "estimasiKembali",
      key: "estimasiKembali",
      width: 115,
      render: (val: string, record: RecordPinjam) => {
        const isLate =
          record.status !== "Selesai" && dayjs(val).isBefore(dayjs(), "day");
        return (
          <Text style={{ fontSize: 13, color: isLate ? "#cf1322" : undefined }}>
            {isLate && <WarningOutlined style={{ marginRight: 4 }} />}
            {dayjs(val).format("DD MMM YYYY")}
          </Text>
        );
      },
    },
    {
      title: "Tujuan",
      dataIndex: "tujuan",
      key: "tujuan",
      ellipsis: true,
      render: (val: string) => (
        <Tooltip title={val}>
          <Text style={{ fontSize: 13 }}>{val}</Text>
        </Tooltip>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 110,
      align: "center",
      render: (status: StatusPinjam) => {
        const cfg = statusConfig[status];
        return (
          <Badge
            status={cfg.antStatus}
            text={
              <Tag color={cfg.color} style={{ margin: 0, fontWeight: 600, fontSize: 12 }}>
                {cfg.label}
              </Tag>
            }
          />
        );
      },
    },
  ];

  const aktifColumns: ColumnsType<RecordPinjam> = [
    ...baseColumns,
    {
      title: "Aksi",
      key: "aksi",
      width: 220,
      align: "center",
      fixed: "right",
      render: (_: unknown, record: RecordPinjam) => (
        <Space size={6}>
          <Tooltip title="Cetak Surat Bukti Peminjaman">
            <Button
              size="small"
              icon={<PrinterOutlined />}
              onClick={() => openPrintModal(record)}
              style={{ borderColor: "#1a3a6b", color: "#1a3a6b" }}
            />
          </Tooltip>
          {(record.status === "Dipinjam" || record.status === "Terlambat") && (
            <Button
              type="primary"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => openKembaliModal(record)}
              style={{
                backgroundColor:
                  record.status === "Terlambat" ? "#cf1322" : "#52c41a",
                borderColor:
                  record.status === "Terlambat" ? "#cf1322" : "#52c41a",
                fontSize: 12,
              }}
            >
              Konfirmasi Kembali
            </Button>
          )}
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

  const riwayatColumns: ColumnsType<RecordPinjam> = [
    ...baseColumns,
    {
      title: "Tgl Kembali",
      dataIndex: "tanggalKembaliAktual",
      key: "tanggalKembaliAktual",
      width: 115,
      render: (val?: string) => (
        <Text style={{ fontSize: 13 }}>
          {val ? dayjs(val).format("DD MMM YYYY") : "-"}
        </Text>
      ),
    },
    {
      title: "Kondisi",
      dataIndex: "kondisiFisik",
      key: "kondisiFisik",
      width: 110,
      align: "center",
      render: (val?: string) => {
        if (!val) return "-";
        const colorMap: Record<string, string> = {
          Baik: "green",
          "Rusak Ringan": "orange",
          "Rusak Berat": "red",
        };
        return <Tag color={colorMap[val] ?? "default"}>{val}</Tag>;
      },
    },
    {
      title: "Aksi",
      key: "aksi",
      width: 110,
      align: "center",
      fixed: "right",
      render: (_: unknown, record: RecordPinjam) => (
        <Space size={6}>
          <Tooltip title="Cetak Surat Bukti Peminjaman">
            <Button
              size="small"
              icon={<PrinterOutlined />}
              onClick={() => openPrintModal(record)}
              style={{ borderColor: "#1a3a6b", color: "#1a3a6b" }}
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

  // ── Toolbar ────────────────────────────────────────────────────────────────

  const Toolbar = () => (
    <Row gutter={[12, 12]} align="middle" style={{ marginBottom: 16 }}>
      <Col xs={24} sm={12} md={8}>
        <Input
          placeholder="Cari peminjam, aset, atau no. transaksi…"
          prefix={<SearchOutlined style={{ color: "#8c8c8c" }} />}
          allowClear
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          style={{ width: '100%' }}
        />
      </Col>
      <Col xs={12} sm={6} md={4}>
        <Select
          placeholder="Filter Status"
          allowClear
          style={{ width: '100%' }}
          value={filterStatus || undefined}
          onChange={(v) => setFilterStatus(v ?? "")}
        >
          <Option value="Dipinjam">Dipinjam</Option>
          <Option value="Terlambat">Terlambat</Option>
          <Option value="Selesai">Selesai</Option>
        </Select>
      </Col>
      <Col xs={24} sm={12} md={6}>
        <RangePicker
          placeholder={["Tgl Mulai", "Tgl Akhir"]}
          format="DD/MM/YYYY"
          onChange={(dates) =>
            setFilterDateRange(dates ? [dates[0], dates[1]] : [null, null])
          }
          style={{ width: '100%' }}
        />
      </Col>
      <Col xs={24} sm={12} md={6}>
        <Space wrap>
          <Tooltip title="Refresh data">
            <Button
              icon={<ReloadOutlined />}
              onClick={fetchPeminjaman}
              loading={isLoading}
            />
          </Tooltip>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              pinjamForm.setFieldsValue({ tanggalPinjam: dayjs() });
              setIsPinjamModal(true);
            }}
          >
            Pinjam Aset
          </Button>
        </Space>
      </Col>
    </Row>
  );

  // ── Summary Cards ──────────────────────────────────────────────────────────

  const SummaryCards = () => (
    <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
      {/* Total Dipinjam */}
      <Col xs={8} sm={8}>
        <Card bodyStyle={{ padding: "14px 16px" }}>
          <Text type="secondary" style={{ fontSize: 12, display: "block" }}>
            Total Dipinjam
          </Text>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#09090b", marginTop: 2 }}>
            {totalDipinjam + totalTerlambat}
          </div>
          <Text type="secondary" style={{ fontSize: 11.5 }}>
            unit aktif
          </Text>
        </Card>
      </Col>

      {/* Terlambat */}
      <Col xs={8} sm={8}>
        <Card bodyStyle={{ padding: "14px 16px" }}>
          <Text type="secondary" style={{ fontSize: 12, display: "block" }}>
            Terlambat
          </Text>
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: totalTerlambat > 0 ? "#dc2626" : "#09090b",
              marginTop: 2,
            }}
          >
            {totalTerlambat}
          </div>
          <Text type="secondary" style={{ fontSize: 11.5 }}>
            lewat batas
          </Text>
        </Card>
      </Col>

      {/* Dikembalikan Hari Ini */}
      <Col xs={8} sm={8}>
        <Card bodyStyle={{ padding: "14px 16px" }}>
          <Text type="secondary" style={{ fontSize: 12, display: "block" }}>
            Kembali Hari Ini
          </Text>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#16a34a", marginTop: 2 }}>
            {dikembalikanHariIni}
          </div>
          <Text type="secondary" style={{ fontSize: 11.5 }}>
            {dayjs().format("DD MMM YYYY")}
          </Text>
        </Card>
      </Col>
    </Row>
  );

  // ── Detail Modal Content ───────────────────────────────────────────────────

  const DetailContent = ({ record }: { record: RecordPinjam }) => {
    const cfg = statusConfig[record.status];
    return (
      <div className="space-y-3">
        <Row gutter={[12, 12]}>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 12 }}>No Transaksi</Text>
            <div><Text code>{record.noTransaksi}</Text></div>
          </Col>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 12 }}>Status</Text>
            <div>
              <Tag color={cfg.color} style={{ fontWeight: 600 }}>
                {cfg.label}
              </Tag>
            </div>
          </Col>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 12 }}>Peminjam</Text>
            <div><Text strong>{record.peminjam}</Text></div>
          </Col>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 12 }}>Jabatan/Unit</Text>
            <div><Text>{record.jabatanUnit}</Text></div>
          </Col>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 12 }}>Nama Aset</Text>
            <div><Text strong>{record.namaAset}</Text></div>
          </Col>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 12 }}>Kode Aset</Text>
            <div><Tag color="blue">{record.kodeAset}</Tag></div>
          </Col>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 12 }}>Tanggal Pinjam</Text>
            <div><Text>{dayjs(record.tanggalPinjam).format("DD MMMM YYYY")}</Text></div>
          </Col>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 12 }}>Estimasi Kembali</Text>
            <div>
              <Text
                style={{
                  color:
                    record.status !== "Selesai" &&
                    dayjs(record.estimasiKembali).isBefore(dayjs(), "day")
                      ? "#cf1322"
                      : undefined,
                }}
              >
                {dayjs(record.estimasiKembali).format("DD MMMM YYYY")}
              </Text>
            </div>
          </Col>
          {record.tanggalKembaliAktual && (
            <Col span={12}>
              <Text type="secondary" style={{ fontSize: 12 }}>Tgl Kembali Aktual</Text>
              <div>
                <Text>{dayjs(record.tanggalKembaliAktual).format("DD MMMM YYYY")}</Text>
              </div>
            </Col>
          )}
          {record.kondisiFisik && (
            <Col span={12}>
              <Text type="secondary" style={{ fontSize: 12 }}>Kondisi Fisik</Text>
              <div>
                <Tag
                  color={
                    record.kondisiFisik === "Baik"
                      ? "green"
                      : record.kondisiFisik === "Rusak Ringan"
                      ? "orange"
                      : "red"
                  }
                >
                  {record.kondisiFisik}
                </Tag>
              </div>
            </Col>
          )}
          <Col span={24}>
            <Text type="secondary" style={{ fontSize: 12 }}>Tujuan Peminjaman</Text>
            <div
              style={{
                background: "#f5f5f5",
                borderRadius: 6,
                padding: "8px 12px",
                marginTop: 4,
                fontSize: 13,
              }}
            >
              {record.tujuan}
            </div>
          </Col>
          {record.catatan && (
            <Col span={24}>
              <Text type="secondary" style={{ fontSize: 12 }}>Catatan</Text>
              <div
                style={{
                  background: "#fffbe6",
                  borderRadius: 6,
                  padding: "8px 12px",
                  marginTop: 4,
                  fontSize: 13,
                }}
              >
                {record.catatan}
              </div>
            </Col>
          )}
        </Row>
      </div>
    );
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div style={{ padding: "24px", background: "#f0f2f5", minHeight: "100vh" }}>
      {/* Page Header */}
      <div style={{ marginBottom: 20 }}>
        <Title level={3} style={{ margin: 0, color: "#262626" }}>
          Utilisasi & Peminjaman Aset
        </Title>
        <Text type="secondary" style={{ fontSize: 14 }}>
          Kelola peminjaman dan pengembalian aset sekolah secara terstruktur
        </Text>
      </div>

      {/* Summary Cards */}
      <SummaryCards />

      {/* Main Content Card */}
      <Card
        bordered={false}
        style={{ borderRadius: 12, boxShadow: "0 1px 4px rgba(0,21,41,.08)" }}
        bodyStyle={{ padding: "20px 24px" }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          size="large"
          style={{ marginBottom: 0 }}
          items={[
            {
              key: "aktif",
              label: (
                <span>
                  <ClockCircleOutlined />
                  Peminjaman Aktif
                  {dataPinjam.length > 0 && (
                    <Badge
                      count={dataPinjam.length}
                      style={{ marginLeft: 8, backgroundColor: "#1890ff" }}
                    />
                  )}
                </span>
              ),
              children: (
                <>
                  <Toolbar />
                  {isMobile ? (
                    isLoading ? (
                      <Skeleton active paragraph={{ rows: 4 }} />
                    ) : filteredAktif.length === 0 ? (
                      <div style={{ padding: 24, textAlign: "center", color: "#71717a" }}>
                        Tidak ada peminjaman aktif
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {filteredAktif.map((record) => (
                          <div
                            key={record.key}
                            style={{
                              border: "1px solid #e4e4e7",
                              borderRadius: 10,
                              padding: 12,
                              background: "#fff",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                              <div style={{ minWidth: 0 }}>
                                <Text code style={{ fontSize: 11 }}>{record.noTransaksi}</Text>
                                <div style={{ fontWeight: 600, fontSize: 14, color: "#09090b", marginTop: 3 }}>
                                  {record.namaAset}
                                </div>
                                <div style={{ fontSize: 12, color: "#71717a", marginTop: 2 }}>
                                  Peminjam: <strong style={{ color: "#09090b" }}>{record.peminjam}</strong> ({record.jabatanUnit})
                                </div>
                              </div>
                              <Tag color={record.status === "Terlambat" ? "error" : "processing"} style={{ margin: 0, flexShrink: 0 }}>
                                {record.status}
                              </Tag>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10, paddingTop: 8, borderTop: "1px solid #f4f4f5" }}>
                              <Text type="secondary" style={{ fontSize: 11.5 }}>
                                Kembali: {dayjs(record.estimasiKembali).format("DD MMM YYYY")}
                              </Text>
                              <Space size={6}>
                                <Button size="small" icon={<PrinterOutlined />} onClick={() => openPrintModal(record)}>
                                  Surat
                                </Button>
                                <Button size="small" type="primary" onClick={() => openKembaliModal(record)}>
                                  Kembali
                                </Button>
                              </Space>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  ) : (
                    <Table<RecordPinjam>
                      columns={aktifColumns}
                      dataSource={filteredAktif}
                      loading={isLoading}
                      rowKey="key"
                      scroll={{ x: 1200 }}
                      pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total) => (
                          <Text type="secondary">{`Total ${total} data`}</Text>
                        ),
                      }}
                      locale={{ emptyText: "Tidak ada peminjaman aktif" }}
                      rowClassName={(record) =>
                        record.status === "Terlambat" ? "bg-red-50" : ""
                      }
                      size="middle"
                    />
                  )}
                </>
              ),
            },
            {
              key: "riwayat",
              label: (
                <span>
                  <CheckCircleOutlined />
                  Riwayat Peminjaman
                </span>
              ),
              children: (
                <>
                  <Toolbar />
                  <Table<RecordPinjam>
                    columns={riwayatColumns}
                    dataSource={filteredRiwayat}
                    loading={isLoading}
                    rowKey="key"
                    scroll={{ x: 1300 }}
                    pagination={{
                      pageSize: 10,
                      showSizeChanger: true,
                      showQuickJumper: true,
                      showTotal: (total) => (
                        <Text type="secondary">{`Total ${total} data`}</Text>
                      ),
                    }}
                    locale={{ emptyText: "Belum ada riwayat peminjaman" }}
                    size="middle"
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      {/* ── Modal: Pinjam Aset ─────────────────────────────────────────────── */}
      <Modal
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <PlusOutlined style={{ color: "#1890ff" }} />
            <span>Pinjam Aset</span>
          </div>
        }
        open={isPinjamModal}
        onCancel={() => {
          setIsPinjamModal(false);
          pinjamForm.resetFields();
        }}
        footer={null}
        width={620}
        destroyOnClose
      >
        <Form
          form={pinjamForm}
          layout="vertical"
          onFinish={handlePinjam}
          style={{ marginTop: 8 }}
        >
          {/* Pilih Aset */}
          <Form.Item
            name="asetId"
            label={
              <div className="flex justify-between items-center w-full">
                <span>Pilih Aset <span className="text-red-500">*</span></span>
                <Button
                  size="small"
                  type="link"
                  icon={<ScanOutlined />}
                  onClick={() => setIsScanModalVisible(true)}
                  className="p-0 text-blue-600 font-medium"
                >
                  Scan QR / Barcode
                </Button>
              </div>
            }
            rules={[{ required: true, message: "Pilih aset yang akan dipinjam" }]}
          >
            <Select
              showSearch
              placeholder="Cari kode atau nama aset…"
              optionFilterProp="children"
              filterOption={(input, option) =>
                String(option?.children ?? "")
                  .toLowerCase()
                  .includes(input.toLowerCase())
              }
              allowClear
            >
              {asetList.map((a) => (
                <Option key={a.id} value={a.id}>
                  {a.kodeAset} — {a.namaAset}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Row gutter={16}>
            {/* Nama Peminjam */}
            <Col span={12}>
              <Form.Item
                name="namaPeminjam"
                label="Nama Peminjam"
                rules={[{ required: true, message: "Nama peminjam wajib diisi" }]}
              >
                <Input placeholder="Masukkan nama lengkap" />
              </Form.Item>
            </Col>

            {/* Jabatan/Unit */}
            <Col span={12}>
              <Form.Item
                name="jabatanUnit"
                label="Jabatan / Unit"
                rules={[{ required: true, message: "Jabatan/unit wajib diisi" }]}
              >
                <Input placeholder="Contoh: Guru TKJ, Staf TU" />
              </Form.Item>
            </Col>
          </Row>

          {/* No HP */}
          <Form.Item
            name="noHp"
            label="No. HP"
            rules={[
              { required: true, message: "No. HP wajib diisi" },
              {
                pattern: /^[0-9+\-\s]{8,15}$/,
                message: "Format nomor HP tidak valid",
              },
            ]}
          >
            <Input placeholder="Contoh: 08123456789" style={{ maxWidth: 240 }} />
          </Form.Item>

          {/* Tujuan Peminjaman */}
          <Form.Item
            name="tujuan"
            label="Tujuan Peminjaman"
            rules={[{ required: true, message: "Tujuan peminjaman wajib diisi" }]}
          >
            <TextArea
              rows={3}
              placeholder="Jelaskan tujuan peminjaman aset…"
              showCount
              maxLength={300}
            />
          </Form.Item>

          <Row gutter={16}>
            {/* Tanggal Pinjam */}
            <Col span={12}>
              <Form.Item
                name="tanggalPinjam"
                label="Tanggal Pinjam"
                rules={[{ required: true, message: "Tanggal pinjam wajib diisi" }]}
              >
                <DatePicker
                  format="DD/MM/YYYY"
                  style={{ width: "100%" }}
                  defaultValue={dayjs()}
                />
              </Form.Item>
            </Col>

            {/* Estimasi Kembali */}
            <Col span={12}>
              <Form.Item
                name="estimasiKembali"
                label="Estimasi Kembali"
                rules={[
                  { required: true, message: "Estimasi kembali wajib diisi" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || !getFieldValue("tanggalPinjam")) {
                        return Promise.resolve();
                      }
                      if (value.isAfter(getFieldValue("tanggalPinjam"), "day")) {
                        return Promise.resolve();
                      }
                      return Promise.reject(
                        new Error("Estimasi kembali harus setelah tanggal pinjam")
                      );
                    },
                  }),
                ]}
              >
                <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>

          {/* Catatan */}
          <Form.Item name="catatan" label="Catatan (Opsional)">
            <TextArea rows={2} placeholder="Catatan tambahan jika ada…" maxLength={200} />
          </Form.Item>

          {/* Actions */}
          <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
            <Row justify="end" gutter={8}>
              <Col>
                <Button
                  onClick={() => {
                    setIsPinjamModal(false);
                    pinjamForm.resetFields();
                  }}
                >
                  Batal
                </Button>
              </Col>
              <Col>
                <Button type="primary" htmlType="submit" loading={isLoading}>
                  Simpan Peminjaman
                </Button>
              </Col>
            </Row>
          </Form.Item>
        </Form>
      </Modal>

      {/* ── Modal: Konfirmasi Pengembalian ────────────────────────────────── */}
      <Modal
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <CheckCircleOutlined style={{ color: "#52c41a" }} />
            <span>Konfirmasi Pengembalian Aset</span>
          </div>
        }
        open={isKembaliModal}
        onCancel={() => {
          setIsKembaliModal(false);
          setSelectedRecord(null);
          kembaliForm.resetFields();
        }}
        footer={null}
        width={560}
        destroyOnClose
      >
        {selectedRecord && (
          <>
            {/* Info Aset */}
            <Card
              size="small"
              bordered
              style={{
                background: "#f6ffed",
                borderColor: "#b7eb8f",
                borderRadius: 8,
                marginBottom: 20,
              }}
            >
              <Row gutter={[8, 4]}>
                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    No Transaksi
                  </Text>
                  <div>
                    <Text code style={{ fontSize: 12 }}>
                      {selectedRecord.noTransaksi}
                    </Text>
                  </div>
                </Col>
                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Peminjam
                  </Text>
                  <div>
                    <Text strong>{selectedRecord.peminjam}</Text>
                  </div>
                </Col>
                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Nama Aset
                  </Text>
                  <div>
                    <Text strong>{selectedRecord.namaAset}</Text>
                  </div>
                </Col>
                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Kode Aset
                  </Text>
                  <div>
                    <Tag color="blue">{selectedRecord.kodeAset}</Tag>
                  </div>
                </Col>
                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Tgl Pinjam
                  </Text>
                  <div>
                    <Text>{dayjs(selectedRecord.tanggalPinjam).format("DD MMM YYYY")}</Text>
                  </div>
                </Col>
                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Est. Kembali
                  </Text>
                  <div>
                    <Text
                      style={{
                        color: dayjs(selectedRecord.estimasiKembali).isBefore(
                          dayjs(),
                          "day"
                        )
                          ? "#cf1322"
                          : undefined,
                      }}
                    >
                      {dayjs(selectedRecord.estimasiKembali).format("DD MMM YYYY")}
                    </Text>
                  </div>
                </Col>
              </Row>
            </Card>

            {/* Form Pengembalian */}
            <Form
              form={kembaliForm}
              layout="vertical"
              onFinish={handleKembali}
            >
              {/* Tanggal Kembali Aktual */}
              <Form.Item
                name="tanggalKembaliAktual"
                label="Tanggal Kembali Aktual"
                rules={[{ required: true, message: "Tanggal kembali aktual wajib diisi" }]}
              >
                <DatePicker
                  format="DD/MM/YYYY"
                  style={{ width: "100%" }}
                  defaultValue={dayjs()}
                />
              </Form.Item>

              {/* Kondisi Fisik */}
              <Form.Item
                name="kondisiFisik"
                label="Kondisi Fisik Aset"
                rules={[{ required: true, message: "Kondisi fisik aset wajib dipilih" }]}
              >
                <Select placeholder="Pilih kondisi fisik aset saat dikembalikan">
                  <Option value="Baik">
                    <Tag color="green" style={{ marginRight: 4 }}>
                      Baik
                    </Tag>
                    Tidak ada kerusakan
                  </Option>
                  <Option value="Rusak Ringan">
                    <Tag color="orange" style={{ marginRight: 4 }}>
                      Rusak Ringan
                    </Tag>
                    Kerusakan minor / estetis
                  </Option>
                  <Option value="Rusak Berat">
                    <Tag color="red" style={{ marginRight: 4 }}>
                      Rusak Berat
                    </Tag>
                    Kerusakan fungsi / parah
                  </Option>
                </Select>
              </Form.Item>

              {/* Foto Kondisi — TODO */}
              {/* TODO: Enable upload foto kondisi fisik aset saat API storage siap */}
              <Form.Item label="Foto Kondisi Aset (Opsional)">
                <Upload disabled listType="picture-card" beforeUpload={() => false}>
                  <div>
                    <UploadOutlined />
                    <div style={{ marginTop: 8, fontSize: 12, color: "#8c8c8c" }}>
                      Upload Foto
                    </div>
                  </div>
                </Upload>
                <Text type="secondary" style={{ fontSize: 11 }}>
                  * Fitur upload foto akan diaktifkan setelah integrasi storage backend
                </Text>
              </Form.Item>

              {/* Catatan Pengembalian */}
              <Form.Item name="catatanPengembalian" label="Catatan Pengembalian (Opsional)">
                <TextArea
                  rows={3}
                  placeholder="Catatan kondisi atau keterangan tambahan saat pengembalian…"
                  maxLength={300}
                  showCount
                />
              </Form.Item>

              {/* Actions */}
              <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
                <Row justify="end" gutter={8}>
                  <Col>
                    <Button
                      onClick={() => {
                        setIsKembaliModal(false);
                        setSelectedRecord(null);
                        kembaliForm.resetFields();
                      }}
                    >
                      Batal
                    </Button>
                  </Col>
                  <Col>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={isLoading}
                      style={{ backgroundColor: "#52c41a", borderColor: "#52c41a" }}
                    >
                      Konfirmasi Pengembalian
                    </Button>
                  </Col>
                </Row>
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>

      {/* ── Modal: Detail Peminjaman ──────────────────────────────────────── */}
      <Modal
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <EyeOutlined style={{ color: "#1890ff" }} />
            <span>Detail Peminjaman</span>
          </div>
        }
        open={isDetailModal}
        onCancel={() => {
          setIsDetailModal(false);
          setSelectedRecord(null);
        }}
        footer={
          <Button
            onClick={() => {
              setIsDetailModal(false);
              setSelectedRecord(null);
            }}
          >
            Tutup
          </Button>
        }
        width={560}
        destroyOnClose
      >
        {selectedRecord && <DetailContent record={selectedRecord} />}
      </Modal>

      {/* ── Modal Scan QR / Barcode Langsung ── */}
      <QRScannerModal
        open={isScanModalVisible}
        onClose={() => setIsScanModalVisible(false)}
        onSelectAsset={handleScanAset}
      />

      {/* ── Modal Cetak Bukti Peminjaman Resmi ── */}
      <BuktiPeminjamanModal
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

export default Utilisasi;
