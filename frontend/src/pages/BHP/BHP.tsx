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
  Tag,
  Tabs,
  Alert,
  Badge,
  Space,
  Typography,
  Tooltip,
  Radio,
  Row,
  Col,
  Card,
  Divider,
  message,
  Spin,
  Popconfirm,
  Dropdown,
  Skeleton,
} from 'antd';
import {
  PlusOutlined,
  SwapOutlined,
  WarningOutlined,
  InboxOutlined,
  ExclamationCircleOutlined,
  ReloadOutlined,
  ShoppingCartOutlined,
  HistoryOutlined,
  FileExcelOutlined,
  ThunderboltOutlined,
  DeleteOutlined,
  MoreOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { exportBhpToExcel } from '../../utils/exportExcel';
import ScanNotaAiModal, { type ScanResultData } from '../../components/AI/ScanNotaAiModal';

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { TextArea } = Input;
const { Option } = Select;

// ─── Types ────────────────────────────────────────────────────────────────────

interface BHPStok {
  id: number;
  kodeBHP: string;
  namaBarang: string;
  satuan: string;
  satuanId: number;
  stokSaatIni: number;
  stokMinimal: number;
  status: 'Aman' | 'Menipis' | 'Habis';
}

interface BHPRiwayat {
  id: number;
  tanggal: string;
  kodeBHP: string;
  namaBarang: string;
  jenis: 'Masuk' | 'Keluar';
  qty: number;
  unitPeminta: string;
  keterangan: string;
}

interface TransaksiFormValues {
  jenis: 'Masuk' | 'Keluar';
  bhpId: number;
  qty: number;
  unitPeminta?: string;
  keterangan?: string;
}

interface TambahBHPFormValues {
  kodeBHP: string;
  namaBarang: string;
  satuanId: number;
  stokAwal: number;
  stokMinimal: number;
}

interface SatuanOption {
  id: number;
  nama: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getStatusFromStock = (stok: number, minimal: number): BHPStok['status'] => {
  if (stok === 0) return 'Habis';
  if (stok <= minimal) return 'Menipis';
  return 'Aman';
};

const statusTagColor: Record<BHPStok['status'], string> = {
  Aman: 'success',
  Menipis: 'warning',
  Habis: 'error',
};

// ─── Mock Data (replace with real API calls) ──────────────────────────────────

const MOCK_STOK: BHPStok[] = [
  { id: 1, kodeBHP: 'BHP-001', namaBarang: 'Kertas HVS A4 80gr', satuan: 'Rim', satuanId: 1, stokSaatIni: 15, stokMinimal: 10, status: 'Aman' },
  { id: 2, kodeBHP: 'BHP-002', namaBarang: 'Tinta Printer Canon Black', satuan: 'Botol', satuanId: 2, stokSaatIni: 3, stokMinimal: 5, status: 'Menipis' },
  { id: 3, kodeBHP: 'BHP-003', namaBarang: 'Spidol Whiteboard Hitam', satuan: 'Buah', satuanId: 3, stokSaatIni: 0, stokMinimal: 10, status: 'Habis' },
  { id: 4, kodeBHP: 'BHP-004', namaBarang: 'Amplop Coklat F4', satuan: 'Pak', satuanId: 4, stokSaatIni: 25, stokMinimal: 5, status: 'Aman' },
  { id: 5, kodeBHP: 'BHP-005', namaBarang: 'Staples No. 10', satuan: 'Kotak', satuanId: 5, stokSaatIni: 2, stokMinimal: 3, status: 'Menipis' },
];

const MOCK_RIWAYAT: BHPRiwayat[] = [
  { id: 1, tanggal: '2025-06-10', kodeBHP: 'BHP-001', namaBarang: 'Kertas HVS A4 80gr', jenis: 'Masuk', qty: 10, unitPeminta: '-', keterangan: 'Pembelian rutin' },
  { id: 2, tanggal: '2025-06-12', kodeBHP: 'BHP-001', namaBarang: 'Kertas HVS A4 80gr', jenis: 'Keluar', qty: 3, unitPeminta: 'Tata Usaha', keterangan: 'Kebutuhan administrasi' },
  { id: 3, tanggal: '2025-06-14', kodeBHP: 'BHP-002', namaBarang: 'Tinta Printer Canon Black', jenis: 'Keluar', qty: 2, unitPeminta: 'Lab Komputer', keterangan: 'Cetak laporan' },
  { id: 4, tanggal: '2025-06-15', kodeBHP: 'BHP-003', namaBarang: 'Spidol Whiteboard Hitam', jenis: 'Keluar', qty: 5, unitPeminta: 'Kelas XI RPL 1', keterangan: 'Kegiatan belajar mengajar' },
  { id: 5, tanggal: '2025-06-16', kodeBHP: 'BHP-005', namaBarang: 'Staples No. 10', jenis: 'Keluar', qty: 1, unitPeminta: 'Perpustakaan', keterangan: 'Penjilidan buku' },
];

const MOCK_SATUAN: SatuanOption[] = [
  { id: 1, nama: 'Rim' },
  { id: 2, nama: 'Botol' },
  { id: 3, nama: 'Buah' },
  { id: 4, nama: 'Pak' },
  { id: 5, nama: 'Kotak' },
  { id: 6, nama: 'Lembar' },
  { id: 7, nama: 'Liter' },
];

// ─── Component ────────────────────────────────────────────────────────────────

const BHPPage: React.FC = () => {
  const isMobile = useIsMobile(640);
  // ── State ──────────────────────────────────────────────────────────────────
  const [dataStok, setDataStok] = useState<BHPStok[]>([]);
  const [dataRiwayat, setDataRiwayat] = useState<BHPRiwayat[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isTransaksiModalVisible, setIsTransaksiModalVisible] = useState<boolean>(false);
  const [isTambahModalVisible, setIsTambahModalVisible] = useState<boolean>(false);
  const [selectedBhp, setSelectedBhp] = useState<BHPStok | null>(null);
  const [activeTab, setActiveTab] = useState<string>('stok');
  const [jenisTransaksi, setJenisTransaksi] = useState<'Masuk' | 'Keluar'>('Keluar');
  const [satuanList, setSatuanList] = useState<SatuanOption[]>(MOCK_SATUAN);
  const [isScanAiOpen, setIsScanAiOpen] = useState<boolean>(false);

  const [transaksiForm] = Form.useForm<TransaksiFormValues>();
  const [tambahForm] = Form.useForm<TambahBHPFormValues>();

  const normalizeSatuanCanonical = (raw: string): string => {
    const clean = (raw || 'Pcs').trim();
    const lower = clean.toLowerCase().replace(/[^a-z0-9]/g, '');
    const map: Record<string, string> = {
      pcs: 'Pcs', pc: 'Pcs', bh: 'Pcs', buah: 'Pcs', biji: 'Pcs', btg: 'Pcs', batang: 'Pcs', eks: 'Pcs', eksemplar: 'Pcs',
      unit: 'Unit',
      pack: 'Pack', pak: 'Pack', paks: 'Pack', packs: 'Pack', bks: 'Pack', bungkus: 'Pack', slop: 'Pack',
      ktk: 'Kotak', kotak: 'Kotak', box: 'Kotak', dus: 'Kotak', dos: 'Kotak', kardus: 'Kotak',
      rim: 'Rim', ream: 'Rim',
      karton: 'Karton', ctn: 'Karton',
      rol: 'Roll', roll: 'Roll', gulung: 'Roll',
      lbr: 'Lembar', lmbr: 'Lembar', lembar: 'Lembar',
      lsn: 'Lusin', lusin: 'Lusin', doz: 'Lusin',
      btl: 'Botol', botol: 'Botol',
      set: 'Set', paket: 'Set', pkt: 'Set',
      ltr: 'Liter', liter: 'Liter', l: 'Liter',
      kg: 'Kg', kilogram: 'Kg', kilo: 'Kg',
      mtr: 'Meter', meter: 'Meter', m: 'Meter',
    };
    return map[lower] || clean.charAt(0).toUpperCase() + clean.slice(1);
  };

  const resolveOrCreateSatuanId = async (
    rawSatuan: string,
    workingList: SatuanOption[],
  ): Promise<number> => {
    const canonical = normalizeSatuanCanonical(rawSatuan);
    const lower = canonical.toLowerCase();

    // 1. Exact case-insensitive match with canonical name
    const exact = workingList.find((st) => st.nama.trim().toLowerCase() === lower);
    if (exact) return exact.id;

    // 2. Alias matching in case Data Master still has an older variant (e.g., Rol vs Roll)
    const aliasGroups: string[][] = [
      ['pcs', 'pc', 'buah', 'bh', 'biji', 'eks'],
      ['pack', 'pak', 'paks', 'bks', 'bungkus', 'slop'],
      ['kotak', 'ktk', 'box', 'dus', 'dos', 'kardus'],
      ['roll', 'rol', 'gulung'],
      ['lembar', 'lbr', 'lmbr'],
      ['lusin', 'lsn', 'doz'],
      ['botol', 'btl'],
      ['liter', 'ltr', 'l'],
      ['kg', 'kilogram', 'kilo'],
      ['rim', 'ream'],
      ['set', 'paket', 'pkt'],
    ];

    const matchedGroup = aliasGroups.find((group) => group.includes(lower));
    if (matchedGroup) {
      const byAlias = workingList.find((st) =>
        matchedGroup.includes(st.nama.trim().toLowerCase()),
      );
      if (byAlias) return byAlias.id;
    }

    // 3. Auto-create canonical unit in Data Master
    try {
      const created = await api.post('/api/master/satuan', { nama: canonical });
      if (created.data?.id) {
        workingList.push({ id: created.data.id, nama: created.data.nama || canonical });
        return created.data.id;
      }
    } catch {
      try {
        const refreshed = await api.get('/api/master/satuan');
        const list: SatuanOption[] = (refreshed.data || []).map((s: any) => ({ id: s.id, nama: s.nama }));
        const foundAfterRefresh = list.find((st) => st.nama.trim().toLowerCase() === lower);
        if (foundAfterRefresh) return foundAfterRefresh.id;
      } catch {
        // ignore
      }
    }

    // 4. Safe fallback
    const safeDefault = workingList.find((st) =>
      ['pcs', 'unit', 'pack', 'kotak', 'rim'].includes(st.nama.trim().toLowerCase()),
    );
    return safeDefault?.id || workingList[0]?.id || 1;
  };

  const normalizeBhpName = (name: string) =>
    (name || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const findMatchingBhp = (
    itemName: string,
    workingList: { id: number; namaBarang: string }[],
  ) => {
    const normTarget = normalizeBhpName(itemName);
    if (!normTarget) return undefined;

    // 1. Exact normalized match
    const exact = workingList.find((s) => normalizeBhpName(s.namaBarang) === normTarget);
    if (exact) return exact;

    // 2. Substring match on normalized names (avoid overly short accidental matches)
    if (normTarget.length >= 5) {
      return workingList.find((s) => {
        const normExisting = normalizeBhpName(s.namaBarang);
        return (
          normExisting.length >= 5 &&
          (normExisting.includes(normTarget) || normTarget.includes(normExisting))
        );
      });
    }
    return undefined;
  };

  const handleApplyAiScan = async (scanData: ScanResultData) => {
    setIsLoading(true);
    try {
      let processed = 0;
      const workingSatuanList = [...satuanList];

      // Always fetch fresh BHP list from server to avoid stale state duplicates
      let workingStok: { id: number; namaBarang: string }[] = dataStok.map((d) => ({
        id: d.id,
        namaBarang: d.namaBarang,
      }));
      try {
        const freshRes = await api.get('/api/bhp');
        if (Array.isArray(freshRes.data)) {
          workingStok = freshRes.data.map((b: any) => ({
            id: b.id,
            namaBarang: b.nama,
          }));
        }
      } catch {
        // fallback to current dataStok
      }

      for (const item of scanData.items) {
        const matched = findMatchingBhp(item.namaBarang, workingStok);

        if (matched) {
          await api.post('/api/bhp/transaksi', {
            bhpId: matched.id,
            jenis: 'Masuk',
            qty: item.qty,
            unitPeminta: `Pembelian / ${scanData.namaToko}`,
            keterangan: `AI Scan Nota ${scanData.nomorNota}`,
          });
          processed++;
        } else {
          const resolvedSatuanId = await resolveOrCreateSatuanId(
            item.satuan,
            workingSatuanList,
          );

          const newKode = `BHP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
          const createdRes = await api.post('/api/bhp', {
            kode: newKode,
            nama: item.namaBarang,
            satuanId: resolvedSatuanId,
            stok: item.qty,
            stokMinimal: 5,
          });
          if (createdRes.data?.id) {
            workingStok.push({
              id: createdRes.data.id,
              namaBarang: createdRes.data.nama || item.namaBarang,
            });
          }
          processed++;
        }
      }
      message.success(`Berhasil menambahkan ${processed} item stok masuk BHP dari nota ${scanData.namaToko}!`);
      fetchSatuan();
      fetchStok();
      fetchRiwayat();
    } catch (err) {
      message.error('Gagal menerapkan data nota ke stok BHP.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Derived ────────────────────────────────────────────────────────────────
  const lowStockItems = dataStok.filter((item) => item.status !== 'Aman');

  // ── Data Fetching ──────────────────────────────────────────────────────────

  const fetchSatuan = useCallback(async () => {
    try {
      const res = await api.get('/api/master/satuan');
      setSatuanList((res.data || []).map((s: any) => ({ id: s.id, nama: s.nama })));
    } catch (e) {
      // ignore
    }
  }, []);

  /**
   * fetchStok – Fetch all BHP stock data from the API.
   */
  const fetchStok = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/bhp');
      const enriched = (res.data || []).map((item: any) => ({
        id: item.id,
        kodeBHP: item.kode,
        namaBarang: item.nama,
        satuan: item.satuan?.nama || '-',
        satuanId: item.satuanId,
        stokSaatIni: item.stok,
        stokMinimal: item.stokMinimal,
        status: getStatusFromStock(item.stok, item.stokMinimal),
      }));
      setDataStok(enriched);
    } catch (error) {
      message.error('Gagal memuat data stok BHP.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * fetchRiwayat – Fetch BHP transaction history from the API.
   */
  const fetchRiwayat = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/bhp/transaksi');
      const mapped = (res.data || []).map((t: any) => ({
        id: t.id,
        tanggal: t.tanggal ? new Date(t.tanggal).toISOString().split('T')[0] : '-',
        kodeBHP: t.bhp?.kode || '-',
        namaBarang: t.bhp?.nama || '-',
        jenis: t.jenis,
        qty: t.qty,
        unitPeminta: t.unitPeminta || '-',
        keterangan: t.keterangan || '-',
      }));
      setDataRiwayat(mapped);
    } catch (error) {
      message.error('Gagal memuat riwayat transaksi BHP.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStok();
    fetchRiwayat();
    fetchSatuan();
  }, [fetchStok, fetchRiwayat, fetchSatuan]);

  // ── Handlers ───────────────────────────────────────────────────────────────

  /**
   * handleTransaksi – Submit a Masuk/Keluar transaction for a BHP item.
   */
  const handleTransaksi = async (values: TransaksiFormValues) => {
    setIsLoading(true);
    try {
      await api.post('/api/bhp/transaksi', {
        bhpId: values.bhpId,
        jenis: values.jenis,
        qty: values.qty,
        unitPeminta: values.unitPeminta,
        keterangan: values.keterangan,
      });

      message.success(`Transaksi ${values.jenis} berhasil dicatat.`);
      setIsTransaksiModalVisible(false);
      transaksiForm.resetFields();
      setSelectedBhp(null);
      fetchStok();
      fetchRiwayat();
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Gagal menyimpan transaksi.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * handleTambahBhp – Add a new BHP item to the system.
   */
  const handleTambahBhp = async (values: TambahBHPFormValues) => {
    setIsLoading(true);
    try {
      await api.post('/api/bhp', {
        kode: values.kodeBHP,
        nama: values.namaBarang,
        satuanId: values.satuanId,
        stok: values.stokAwal || 0,
        stokMinimal: values.stokMinimal || 5,
      });

      message.success('Data BHP berhasil ditambahkan.');
      setIsTambahModalVisible(false);
      tambahForm.resetFields();
      fetchStok();
    } catch (error) {
      message.error('Gagal menambahkan data BHP.');
    } finally {
      setIsLoading(false);
    }
  };

  const openTransaksiModal = (bhp?: BHPStok) => {
    transaksiForm.resetFields();
    transaksiForm.setFieldsValue({ jenis: 'Keluar' });
    setJenisTransaksi('Keluar');
    if (bhp) {
      setSelectedBhp(bhp);
      transaksiForm.setFieldValue('bhpId', bhp.id);
    } else {
      setSelectedBhp(null);
    }
    setIsTransaksiModalVisible(true);
  };

  const openTambahModal = () => {
    tambahForm.resetFields();
    setIsTambahModalVisible(true);
  };

  const handleDeleteBhp = async (record: BHPStok) => {
    try {
      await api.delete(`/api/bhp/${record.id}`);
      message.success(`Barang "${record.namaBarang}" berhasil dihapus.`);
      fetchStok();
      fetchRiwayat();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Gagal menghapus barang BHP.');
    }
  };

  // ── Columns ────────────────────────────────────────────────────────────────

  const stokColumns: ColumnsType<BHPStok> = [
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
      title: 'Kode BHP',
      dataIndex: 'kodeBHP',
      key: 'kodeBHP',
      width: 110,
      render: (val: string) => (
        <Text code style={{ fontSize: 12 }}>
          {val}
        </Text>
      ),
    },
    {
      title: 'Nama Barang',
      dataIndex: 'namaBarang',
      key: 'namaBarang',
      ellipsis: true,
      render: (val: string) => <Text strong>{val}</Text>,
    },
    {
      title: 'Satuan',
      dataIndex: 'satuan',
      key: 'satuan',
      width: 80,
      align: 'center',
      render: (val: string) => <Tag>{val}</Tag>,
    },
    {
      title: 'Stok Saat Ini',
      dataIndex: 'stokSaatIni',
      key: 'stokSaatIni',
      width: 115,
      align: 'center',
      sorter: (a, b) => a.stokSaatIni - b.stokSaatIni,
      render: (val: number, record: BHPStok) => {
        const isLow = val <= record.stokMinimal;
        return isLow ? (
          <Badge
            count={val}
            style={{ backgroundColor: val === 0 ? '#ff4d4f' : '#fa8c16', minWidth: 36, padding: '0 8px', fontSize: 13 }}
            overflowCount={9999}
          />
        ) : (
          <Text strong style={{ color: '#52c41a', fontSize: 15 }}>
            {val}
          </Text>
        );
      },
    },
    {
      title: 'Stok Minimal',
      dataIndex: 'stokMinimal',
      key: 'stokMinimal',
      width: 110,
      align: 'center',
      render: (val: number) => <Text type="secondary">{val}</Text>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      align: 'center',
      filters: [
        { text: 'Aman', value: 'Aman' },
        { text: 'Menipis', value: 'Menipis' },
        { text: 'Habis', value: 'Habis' },
      ],
      onFilter: (value, record) => record.status === value,
      render: (status: BHPStok['status']) => (
        <Tag color={statusTagColor[status]} style={{ fontWeight: 600, borderRadius: 20, padding: '1px 10px' }}>
          {status}
        </Tag>
      ),
    },
    {
      title: 'Aksi',
      key: 'aksi',
      width: 165,
      align: 'center',
      render: (_: unknown, record: BHPStok) => (
        <Space size={6}>
          <Tooltip title="Catat Transaksi Masuk / Keluar">
            <Button
              type="primary"
              size="small"
              icon={<SwapOutlined />}
              onClick={() => openTransaksiModal(record)}
              style={{ borderRadius: 6 }}
            >
              Transaksi
            </Button>
          </Tooltip>
          <Popconfirm
            title={`Hapus "${record.namaBarang}"?`}
            description="Barang dan riwayat transaksinya akan dihapus."
            okText="Hapus"
            cancelText="Batal"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDeleteBhp(record)}
          >
            <Button
              danger
              size="small"
              icon={<DeleteOutlined />}
              title="Hapus Barang"
              style={{ borderRadius: 6 }}
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const riwayatColumns: ColumnsType<BHPRiwayat> = [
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
      title: 'Tanggal',
      dataIndex: 'tanggal',
      key: 'tanggal',
      width: 115,
      sorter: (a, b) => a.tanggal.localeCompare(b.tanggal),
      defaultSortOrder: 'descend',
      render: (val: string) => (
        <Text style={{ fontSize: 13 }}>{val}</Text>
      ),
    },
    {
      title: 'Kode BHP',
      dataIndex: 'kodeBHP',
      key: 'kodeBHP',
      width: 110,
      render: (val: string) => (
        <Text code style={{ fontSize: 12 }}>
          {val}
        </Text>
      ),
    },
    {
      title: 'Nama Barang',
      dataIndex: 'namaBarang',
      key: 'namaBarang',
      ellipsis: true,
    },
    {
      title: 'Jenis',
      dataIndex: 'jenis',
      key: 'jenis',
      width: 90,
      align: 'center',
      filters: [
        { text: 'Masuk', value: 'Masuk' },
        { text: 'Keluar', value: 'Keluar' },
      ],
      onFilter: (value, record) => record.jenis === value,
      render: (jenis: BHPRiwayat['jenis']) => (
        <Tag
          color={jenis === 'Masuk' ? 'blue' : 'orange'}
          style={{ fontWeight: 600, borderRadius: 20, padding: '1px 10px' }}
          icon={jenis === 'Masuk' ? <InboxOutlined /> : <ShoppingCartOutlined />}
        >
          {jenis}
        </Tag>
      ),
    },
    {
      title: 'Qty',
      dataIndex: 'qty',
      key: 'qty',
      width: 70,
      align: 'center',
      render: (val: number, record: BHPRiwayat) => (
        <Text strong style={{ color: record.jenis === 'Masuk' ? '#1677ff' : '#fa8c16' }}>
          {record.jenis === 'Masuk' ? `+${val}` : `-${val}`}
        </Text>
      ),
    },
    {
      title: 'Unit Peminta',
      dataIndex: 'unitPeminta',
      key: 'unitPeminta',
      width: 140,
      ellipsis: true,
    },
    {
      title: 'Keterangan',
      dataIndex: 'keterangan',
      key: 'keterangan',
      ellipsis: true,
      render: (val: string) => <Text type="secondary">{val}</Text>,
    },
  ];

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* ── Page Header (Clean & Compact) ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0, color: '#0f172a', fontWeight: 700, letterSpacing: '-0.02em' }}>
            Barang Habis Pakai (BHP)
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Stok dan transaksi barang habis pakai sekolah
          </Text>
        </div>
        <Space size={8}>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={openTambahModal}
          >
            Tambah
          </Button>
          <Button
            icon={<SwapOutlined />}
            onClick={() => openTransaksiModal()}
          >
            Transaksi
          </Button>
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                {
                  key: 'scan-ai',
                  icon: <ThunderboltOutlined style={{ color: '#7c3aed' }} />,
                  label: 'Scan Nota BHP (AI)',
                  onClick: () => setIsScanAiOpen(true),
                },
                {
                  key: 'excel',
                  icon: <FileExcelOutlined style={{ color: '#059669' }} />,
                  label: 'Ekspor Excel (.xlsx)',
                  onClick: () => {
                    exportBhpToExcel(dataStok, dataRiwayat);
                    message.success('File laporan BHP (.xlsx) berhasil diunduh!');
                  },
                },
                { type: 'divider' },
                {
                  key: 'refresh',
                  icon: <ReloadOutlined />,
                  label: 'Muat Ulang Data',
                  onClick: () => {
                    fetchStok();
                    fetchRiwayat();
                  },
                },
              ],
            }}
          >
            <Button icon={<MoreOutlined />} title="Menu Lainnya" />
          </Dropdown>
        </Space>
      </div>

      {/* ── Compact Low-Stock Alert ── */}
      {lowStockItems.length > 0 && (
        <Alert
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          style={{ marginBottom: 14, borderRadius: 10, padding: '8px 14px' }}
          message={
            <Text style={{ fontSize: 13 }}>
              <Text strong style={{ color: '#b45309' }}>
                {lowStockItems.length} item BHP
              </Text>{' '}
              stoknya menipis atau habis.
            </Text>
          }
          closable
        />
      )}

      {/* ── Compact 1-Row Summary Strip ── */}
      <Row gutter={[10, 10]} style={{ marginBottom: 16 }}>
        <Col xs={8} sm={8}>
          <Card bodyStyle={{ padding: '12px 14px' }}>
            <Text type="secondary" style={{ fontSize: 11.5, display: 'block' }}>
              Total Item
            </Text>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
              {dataStok.length}
            </div>
          </Card>
        </Col>
        <Col xs={8} sm={8}>
          <Card bodyStyle={{ padding: '12px 14px' }}>
            <Text type="secondary" style={{ fontSize: 11.5, display: 'block' }}>
              Menipis / Habis
            </Text>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#d97706', marginTop: 2 }}>
              {lowStockItems.length}
            </div>
          </Card>
        </Col>
        <Col xs={8} sm={8}>
          <Card bodyStyle={{ padding: '12px 14px' }}>
            <Text type="secondary" style={{ fontSize: 11.5, display: 'block' }}>
              Stok Aman
            </Text>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#059669', marginTop: 2 }}>
              {dataStok.filter((i) => i.status === 'Aman').length}
            </div>
          </Card>
        </Col>
      </Row>

      {/* ── Tabs ── */}
      <Card bodyStyle={{ padding: 0 }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          size="middle"
          style={{ padding: '0 16px' }}
          tabBarStyle={{ marginBottom: 0, borderBottom: '1px solid #f1f5f9' }}
        >
          {/* ── Tab 1: Stok Gudang ── */}
          <TabPane
            tab={
              <span className="flex items-center gap-1">
                <InboxOutlined />
                Stok Gudang
                <Badge
                  count={dataStok.length}
                  style={{ backgroundColor: '#1a3353', marginLeft: 4 }}
                  overflowCount={999}
                />
              </span>
            }
            key="stok"
          >
            <div style={{ padding: '14px 0' }}>
              {isMobile ? (
                isLoading ? (
                  <Skeleton active paragraph={{ rows: 4 }} />
                ) : dataStok.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: '#71717a' }}>
                    Belum ada data BHP
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {dataStok.map((record) => (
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
                            <Text code style={{ fontSize: 11 }}>{record.kodeBHP}</Text>
                            <div style={{ fontWeight: 600, fontSize: 14, color: '#09090b', marginTop: 3 }}>
                              {record.namaBarang}
                            </div>
                            <div style={{ fontSize: 12, color: '#71717a', marginTop: 2 }}>
                              Stok: <strong style={{ color: '#09090b' }}>{record.stokSaatIni} {record.satuan}</strong> (Min: {record.stokMinimal})
                            </div>
                          </div>
                          <Tag color={statusTagColor[record.status]} style={{ margin: 0, flexShrink: 0 }}>
                            {record.status}
                          </Tag>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 10, paddingTop: 8, borderTop: '1px solid #f4f4f5' }}>
                          <Button size="small" type="primary" icon={<SwapOutlined />} onClick={() => openTransaksiModal(record)}>
                            Transaksi
                          </Button>
                          <Popconfirm
                            title={`Hapus "${record.namaBarang}"?`}
                            description="Barang dan riwayat transaksinya akan dihapus."
                            okText="Hapus"
                            cancelText="Batal"
                            okButtonProps={{ danger: true }}
                            onConfirm={() => handleDeleteBhp(record)}
                          >
                            <Button size="small" danger icon={<DeleteOutlined />} />
                          </Popconfirm>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <Spin spinning={isLoading}>
                  <Table<BHPStok>
                    columns={stokColumns}
                    dataSource={dataStok}
                    rowKey="id"
                    pagination={{
                      pageSize: 10,
                      showSizeChanger: true,
                      showQuickJumper: true,
                      showTotal: (total) => `Total ${total} item`,
                    }}
                    size="middle"
                    scroll={{ x: 780 }}
                    rowClassName={(record) =>
                      record.status === 'Habis'
                        ? 'bg-red-50'
                        : record.status === 'Menipis'
                        ? 'bg-orange-50'
                        : ''
                    }
                    locale={{ emptyText: 'Belum ada data BHP' }}
                  />
                </Spin>
              )}
            </div>
          </TabPane>

          {/* ── Tab 2: Riwayat Transaksi ── */}
          <TabPane
            tab={
              <span className="flex items-center gap-1">
                <HistoryOutlined />
                Riwayat Transaksi
                <Badge
                  count={dataRiwayat.length}
                  style={{ backgroundColor: '#722ed1', marginLeft: 4 }}
                  overflowCount={999}
                />
              </span>
            }
            key="riwayat"
          >
            <div style={{ padding: '16px 0' }}>
              <Spin spinning={isLoading}>
                <Table<BHPRiwayat>
                  columns={riwayatColumns}
                  dataSource={dataRiwayat}
                  rowKey="id"
                  pagination={{
                    pageSize: 10,
                    showSizeChanger: true,
                    showQuickJumper: true,
                    showTotal: (total) => `Total ${total} transaksi`,
                  }}
                  size="middle"
                  scroll={{ x: 820 }}
                  locale={{ emptyText: 'Belum ada riwayat transaksi' }}
                />
              </Spin>
            </div>
          </TabPane>
        </Tabs>
      </Card>

      {/* ── Modal: Transaksi ── */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <SwapOutlined style={{ color: '#1a3353' }} />
            <span>Catat Transaksi BHP</span>
          </div>
        }
        open={isTransaksiModalVisible}
        onCancel={() => {
          setIsTransaksiModalVisible(false);
          transaksiForm.resetFields();
          setSelectedBhp(null);
        }}
        footer={null}
        destroyOnClose
        width={520}
        style={{ top: 60 }}
      >
        <Divider style={{ margin: '12px 0' }} />
        <Form
          form={transaksiForm}
          layout="vertical"
          onFinish={handleTransaksi}
          initialValues={{ jenis: 'Keluar', qty: 1 }}
        >
          {/* Jenis Transaksi */}
          <Form.Item
            label={<Text strong>Jenis Transaksi</Text>}
            name="jenis"
            rules={[{ required: true, message: 'Pilih jenis transaksi' }]}
          >
            <Radio.Group
              buttonStyle="solid"
              onChange={(e) => setJenisTransaksi(e.target.value)}
            >
              <Radio.Button value="Masuk" style={{ borderRadius: '8px 0 0 8px' }}>
                📥 Masuk
              </Radio.Button>
              <Radio.Button value="Keluar" style={{ borderRadius: '0 8px 8px 0' }}>
                📤 Keluar
              </Radio.Button>
            </Radio.Group>
          </Form.Item>

          {/* Pilih BHP */}
          <Form.Item
            label={<Text strong>Pilih BHP</Text>}
            name="bhpId"
            rules={[{ required: true, message: 'Pilih barang BHP' }]}
          >
            <Select
              showSearch
              placeholder="Cari dan pilih barang BHP..."
              optionFilterProp="children"
              style={{ borderRadius: 8 }}
              onChange={(val) => {
                const found = dataStok.find((b) => b.id === val) || null;
                setSelectedBhp(found);
              }}
            >
              {dataStok.map((bhp) => (
                <Option key={bhp.id} value={bhp.id} disabled={jenisTransaksi === 'Keluar' && bhp.stokSaatIni === 0}>
                  <div className="flex justify-between items-center">
                    <span>{bhp.namaBarang}</span>
                    <Tag
                      color={statusTagColor[bhp.status]}
                      style={{ fontSize: 11, marginLeft: 8 }}
                    >
                      Stok: {bhp.stokSaatIni} {bhp.satuan}
                    </Tag>
                  </div>
                </Option>
              ))}
            </Select>
          </Form.Item>

          {/* Info Stok */}
          {selectedBhp && (
            <div
              style={{
                background: '#f6f9ff',
                border: '1px solid #d9e6ff',
                borderRadius: 8,
                padding: '10px 14px',
                marginBottom: 16,
              }}
            >
              <Row gutter={16}>
                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: 12 }}>Kode BHP</Text>
                  <div>
                    <Text code>{selectedBhp.kodeBHP}</Text>
                  </div>
                </Col>
                <Col span={12}>
                  <Text type="secondary" style={{ fontSize: 12 }}>Stok Tersedia</Text>
                  <div>
                    <Text
                      strong
                      style={{
                        color:
                          selectedBhp.stokSaatIni === 0
                            ? '#ff4d4f'
                            : selectedBhp.stokSaatIni <= selectedBhp.stokMinimal
                            ? '#fa8c16'
                            : '#52c41a',
                      }}
                    >
                      {selectedBhp.stokSaatIni} {selectedBhp.satuan}
                    </Text>
                  </div>
                </Col>
              </Row>
            </div>
          )}

          {/* Qty */}
          <Form.Item
            label={<Text strong>Jumlah (Qty)</Text>}
            name="qty"
            rules={[
              { required: true, message: 'Masukkan jumlah' },
              { type: 'number', min: 1, message: 'Qty minimal 1' },
              {
                validator: (_, value) => {
                  if (
                    jenisTransaksi === 'Keluar' &&
                    selectedBhp &&
                    value > selectedBhp.stokSaatIni
                  ) {
                    return Promise.reject(
                      new Error(`Melebihi stok tersedia (${selectedBhp.stokSaatIni})`)
                    );
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <InputNumber
              min={1}
              max={jenisTransaksi === 'Keluar' ? selectedBhp?.stokSaatIni : undefined}
              placeholder="Masukkan jumlah"
              style={{ width: '100%', borderRadius: 8 }}
              addonAfter={selectedBhp?.satuan || '-'}
            />
          </Form.Item>

          {/* Unit Peminta (required for Keluar) */}
          <Form.Item
            label={<Text strong>Unit Peminta</Text>}
            name="unitPeminta"
            rules={[
              {
                required: jenisTransaksi === 'Keluar',
                message: 'Unit peminta wajib diisi untuk transaksi Keluar',
              },
            ]}
          >
            <Input
              placeholder={
                jenisTransaksi === 'Keluar'
                  ? 'Contoh: Kelas XI RPL 1, Lab Komputer...'
                  : 'Opsional untuk transaksi masuk'
              }
              style={{ borderRadius: 8 }}
            />
          </Form.Item>

          {/* Keterangan */}
          <Form.Item label={<Text strong>Keterangan</Text>} name="keterangan">
            <TextArea
              rows={3}
              placeholder="Catatan tambahan (opsional)..."
              style={{ borderRadius: 8 }}
            />
          </Form.Item>

          <Divider style={{ margin: '8px 0 16px' }} />

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button
              onClick={() => {
                setIsTransaksiModalVisible(false);
                transaksiForm.resetFields();
                setSelectedBhp(null);
              }}
              style={{ borderRadius: 8 }}
            >
              Batal
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={isLoading}
              icon={<SwapOutlined />}
              style={{ backgroundColor: '#1a3353', borderRadius: 8 }}
            >
              Simpan Transaksi
            </Button>
          </div>
        </Form>
      </Modal>

      {/* ── Modal: Tambah BHP ── */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <PlusOutlined style={{ color: '#1a3353' }} />
            <span>Tambah Data BHP</span>
          </div>
        }
        open={isTambahModalVisible}
        onCancel={() => {
          setIsTambahModalVisible(false);
          tambahForm.resetFields();
        }}
        footer={null}
        destroyOnClose
        width={520}
        style={{ top: 60 }}
      >
        <Divider style={{ margin: '12px 0' }} />
        <Form
          form={tambahForm}
          layout="vertical"
          onFinish={handleTambahBhp}
          initialValues={{ stokAwal: 0, stokMinimal: 5 }}
        >
          <Row gutter={16}>
            {/* Kode BHP */}
            <Col span={12}>
              <Form.Item
                label={<Text strong>Kode BHP</Text>}
                name="kodeBHP"
                rules={[{ required: true, message: 'Kode BHP wajib diisi' }]}
              >
                <Input
                  placeholder="Contoh: BHP-006"
                  style={{ borderRadius: 8, textTransform: 'uppercase' }}
                />
              </Form.Item>
            </Col>

            {/* Satuan */}
            <Col span={12}>
              <Form.Item
                label={<Text strong>Satuan</Text>}
                name="satuanId"
                rules={[{ required: true, message: 'Pilih satuan' }]}
              >
                <Select
                  placeholder="Pilih satuan..."
                  style={{ borderRadius: 8 }}
                  showSearch
                  optionFilterProp="children"
                >
                  {satuanList.map((s) => (
                    <Option key={s.id} value={s.id}>
                      {s.nama}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          {/* Nama Barang */}
          <Form.Item
            label={<Text strong>Nama Barang</Text>}
            name="namaBarang"
            rules={[{ required: true, message: 'Nama barang wajib diisi' }]}
          >
            <Input
              placeholder="Contoh: Kertas HVS F4 70gr"
              style={{ borderRadius: 8 }}
            />
          </Form.Item>

          <Row gutter={16}>
            {/* Stok Awal */}
            <Col span={12}>
              <Form.Item
                label={<Text strong>Stok Awal</Text>}
                name="stokAwal"
                rules={[
                  { required: true, message: 'Stok awal wajib diisi' },
                  { type: 'number', min: 0, message: 'Stok minimal 0' },
                ]}
              >
                <InputNumber
                  min={0}
                  placeholder="0"
                  style={{ width: '100%', borderRadius: 8 }}
                />
              </Form.Item>
            </Col>

            {/* Stok Minimal */}
            <Col span={12}>
              <Form.Item
                label={
                  <span>
                    <Text strong>Stok Minimal</Text>
                    <Tooltip title="Sistem akan memberi peringatan saat stok mencapai angka ini">
                      <ExclamationCircleOutlined style={{ marginLeft: 6, color: '#fa8c16' }} />
                    </Tooltip>
                  </span>
                }
                name="stokMinimal"
                rules={[
                  { required: true, message: 'Stok minimal wajib diisi' },
                  { type: 'number', min: 1, message: 'Stok minimal harus >= 1' },
                ]}
              >
                <InputNumber
                  min={1}
                  placeholder="5"
                  style={{ width: '100%', borderRadius: 8 }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider style={{ margin: '8px 0 16px' }} />

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button
              onClick={() => {
                setIsTambahModalVisible(false);
                tambahForm.resetFields();
              }}
              style={{ borderRadius: 8 }}
            >
              Batal
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={isLoading}
              icon={<PlusOutlined />}
              style={{ backgroundColor: '#1a3353', borderRadius: 8 }}
            >
              Simpan BHP
            </Button>
          </div>
        </Form>
      </Modal>

      {/* ── Modal: AI Scan Nota Belanja BHP ── */}
      <ScanNotaAiModal
        open={isScanAiOpen}
        onClose={() => setIsScanAiOpen(false)}
        targetModule="BHP"
        onApply={handleApplyAiScan}
      />
    </div>
  );
};

export default BHPPage;
