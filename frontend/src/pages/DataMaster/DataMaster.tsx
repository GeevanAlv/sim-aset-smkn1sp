import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api';
import {
  Card,
  Tabs,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Popconfirm,
  Typography,
  Space,
  Tag,
  Tooltip,
  message,
  Divider,
  Row,
  Col,
  Badge,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  EditOutlined,
  DeleteOutlined,
  PlusOutlined,
  AppstoreOutlined,
  ShoppingOutlined,
  UserOutlined,
  ExclamationCircleOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { TextArea } = Input;

// ─── Type Definitions ──────────────────────────────────────────────────────────

interface KategoriAset {
  id: number;
  namaKategori: string;
  deskripsi: string;
  createdAt: string;
}

interface SatuanBarang {
  id: number;
  namaSatuan: string;
  keterangan: string;
  createdAt: string;
}

interface PenanggungJawab {
  id: number;
  nip: string;
  namaLengkap: string;
  jabatan: string;
  noHp: string;
}

type TabKey = 'kategori' | 'satuan' | 'penanggung_jawab';
type AnyRecord = KategoriAset | SatuanBarang | PenanggungJawab;

// ─── Dummy / Seed Data ─────────────────────────────────────────────────────────

const dummyKategori: KategoriAset[] = [
  { id: 1, namaKategori: 'Elektronik', deskripsi: 'Perangkat elektronik seperti komputer, proyektor, dll.', createdAt: '2024-01-10' },
  { id: 2, namaKategori: 'Furnitur', deskripsi: 'Meja, kursi, lemari, dan perabot ruangan lainnya.', createdAt: '2024-01-12' },
  { id: 3, namaKategori: 'Kendaraan', deskripsi: 'Kendaraan operasional sekolah.', createdAt: '2024-02-05' },
  { id: 4, namaKategori: 'Alat Tulis', deskripsi: 'Perlengkapan alat tulis kantor dan belajar.', createdAt: '2024-02-20' },
  { id: 5, namaKategori: 'Olahraga', deskripsi: 'Peralatan dan perlengkapan olahraga sekolah.', createdAt: '2024-03-01' },
];

const dummySatuan: SatuanBarang[] = [
  { id: 1, namaSatuan: 'Unit', keterangan: 'Digunakan untuk barang yang berdiri sendiri.', createdAt: '2024-01-10' },
  { id: 2, namaSatuan: 'Set', keterangan: 'Digunakan untuk barang yang merupakan satu kesatuan.', createdAt: '2024-01-15' },
  { id: 3, namaSatuan: 'Buah', keterangan: 'Digunakan untuk menghitung barang satuan kecil.', createdAt: '2024-02-01' },
  { id: 4, namaSatuan: 'Rim', keterangan: 'Digunakan untuk kertas dan sejenisnya.', createdAt: '2024-02-18' },
  { id: 5, namaSatuan: 'Lusin', keterangan: 'Dua belas satuan barang.', createdAt: '2024-03-10' },
];

const dummyPenanggungJawab: PenanggungJawab[] = [
  { id: 1, nip: '197601012005011001', namaLengkap: 'Budi Santoso, S.Pd.', jabatan: 'Kepala Sekolah', noHp: '081234567890' },
  { id: 2, nip: '198503152010012002', namaLengkap: 'Siti Rahayu, M.Pd.', jabatan: 'Wakasek Sarana & Prasarana', noHp: '082345678901' },
  { id: 3, nip: '199001202015011003', namaLengkap: 'Ahmad Fauzi, S.T.', jabatan: 'Kepala Laboratorium', noHp: '083456789012' },
  { id: 4, nip: '198712052014022004', namaLengkap: 'Dewi Lestari, S.E.', jabatan: 'Kepala Tata Usaha', noHp: '084567890123' },
  { id: 5, nip: '199205102018031005', namaLengkap: 'Eko Prasetyo, S.Kom.', jabatan: 'Teknisi IT', noHp: '085678901234' },
];

// ─── Main Component ────────────────────────────────────────────────────────────

const DataMaster: React.FC = () => {
  // ── State ────────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<TabKey>('kategori');
  const [dataList, setDataList] = useState<AnyRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [editRecord, setEditRecord] = useState<any>(null);
  const [searchText, setSearchText] = useState<string>('');

  const [form] = Form.useForm();

  // ── Tab Meta ─────────────────────────────────────────────────────────────────
  const tabMeta: Record<TabKey, { title: string; description: string; modalTitle: string; addLabel: string }> = {
    kategori: {
      title: 'Kategori Aset',
      description: 'Kelola kategori untuk pengelompokan aset sekolah agar lebih terorganisir.',
      modalTitle: 'Data Kategori Aset',
      addLabel: 'Tambah Kategori',
    },
    satuan: {
      title: 'Satuan Barang',
      description: 'Kelola satuan pengukuran barang/aset yang digunakan dalam pencatatan.',
      modalTitle: 'Data Satuan Barang',
      addLabel: 'Tambah Satuan',
    },
    penanggung_jawab: {
      title: 'Penanggung Jawab',
      description: 'Kelola data penanggung jawab aset yang bertanggung jawab atas aset sekolah.',
      modalTitle: 'Data Penanggung Jawab',
      addLabel: 'Tambah Penanggung Jawab',
    },
  };

  // ── Fetch Data ───────────────────────────────────────────────────────────────
  const getEndpoint = (tab: TabKey) =>
    tab === 'penanggung_jawab' ? '/api/master/penanggung-jawab' : `/api/master/${tab}`;

  const fetchData = useCallback(async (tab: TabKey) => {
    setIsLoading(true);
    setSearchText('');
    try {
      const response = await api.get(getEndpoint(tab));
      const raw = response.data || [];
      const normalized = raw.map((item: any) => ({
        ...item,
        namaKategori: item.nama || item.namaKategori,
        namaSatuan: item.nama || item.namaSatuan,
        keterangan: item.deskripsi || item.keterangan || '-',
        namaLengkap: item.nama || item.namaLengkap,
        noHp: item.noHp || '-',
      }));
      setDataList(normalized);
    } catch (err: any) {
      message.error('Gagal memuat data dari server.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(activeTab);
  }, [activeTab, fetchData]);

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handleTabChange = (key: string) => {
    setActiveTab(key as TabKey);
  };

  const handleOpenAdd = () => {
    setEditRecord(null);
    form.resetFields();
    if (activeTab === 'kategori') {
      form.setFieldsValue({ masaManfaatBulan: 48 });
    }
    setIsModalVisible(true);
  };

  const handleOpenEdit = (record: any) => {
    setEditRecord(record);
    form.setFieldsValue({
      ...record,
      namaKategori: record.nama || record.namaKategori,
      namaSatuan: record.nama || record.namaSatuan,
      namaLengkap: record.nama || record.namaLengkap,
    });
    setIsModalVisible(true);
  };

  const handleModalClose = () => {
    setIsModalVisible(false);
    setEditRecord(null);
    form.resetFields();
  };

  const handleSubmit = async (values: any) => {
    setIsLoading(true);
    try {
      const endpoint = getEndpoint(activeTab);
      let payload: any = {};
      if (activeTab === 'kategori') {
        payload = {
          nama: values.namaKategori || values.nama,
          deskripsi: values.deskripsi,
          masaManfaatBulan:
            values.masaManfaatBulan !== undefined ? Number(values.masaManfaatBulan) : 48,
        };
      } else if (activeTab === 'satuan') {
        payload = {
          nama: values.namaSatuan || values.nama,
        };
      } else {
        payload = {
          nip: values.nip,
          nama: values.namaLengkap || values.nama,
          jabatan: values.jabatan,
        };
      }

      if (editRecord) {
        await api.put(`${endpoint}/${editRecord.id}`, payload);
        message.success('Data berhasil diperbarui!');
      } else {
        await api.post(endpoint, payload);
        message.success('Data berhasil ditambahkan!');
      }
      handleModalClose();
      fetchData(activeTab);
    } catch (err: any) {
      const serverMsg = err.response?.data?.message;
      message.error(serverMsg || 'Terjadi kesalahan saat menyimpan data.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    setIsLoading(true);
    try {
      const endpoint = getEndpoint(activeTab);
      await api.delete(`${endpoint}/${id}`);
      message.success('Data berhasil dihapus!');
      fetchData(activeTab);
    } catch (err: any) {
      const serverMsg = err.response?.data?.message;
      message.error(serverMsg || 'Gagal menghapus data.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Filtered Data ────────────────────────────────────────────────────────────
  const filteredData = (dataList as any[]).filter((item) => {
    const lower = searchText.toLowerCase();
    return Object.values(item).some((val) =>
      String(val).toLowerCase().includes(lower)
    );
  });

  // ── Action Column Renderer ───────────────────────────────────────────────────
  const renderActions = (record: any) => (
    <Space size={4}>
      <Tooltip title="Edit Data">
        <Button
          type="primary"
          ghost
          size="small"
          icon={<EditOutlined />}
          onClick={() => handleOpenEdit(record)}
          className="border-blue-400 text-blue-500 hover:bg-blue-50"
        />
      </Tooltip>
      <Popconfirm
        title="Hapus Data"
        description="Apakah Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan."
        icon={<ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />}
        onConfirm={() => handleDelete(record.id)}
        okText="Ya, Hapus"
        cancelText="Batal"
        okButtonProps={{ danger: true }}
      >
        <Tooltip title="Hapus Data">
          <Button
            danger
            size="small"
            icon={<DeleteOutlined />}
          />
        </Tooltip>
      </Popconfirm>
    </Space>
  );

  // ── Column Definitions ───────────────────────────────────────────────────────
  const kategoriColumns: ColumnsType<KategoriAset> = [
    {
      title: 'No',
      key: 'no',
      width: 60,
      align: 'center',
      render: (_: any, __: any, index: number) => (
        <Text type="secondary" className="text-xs font-medium">{index + 1}</Text>
      ),
    },
    {
      title: 'Nama Kategori',
      dataIndex: 'namaKategori',
      key: 'namaKategori',
      sorter: (a, b) => a.namaKategori.localeCompare(b.namaKategori),
      render: (val: string) => (
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
          <Text strong>{val}</Text>
        </div>
      ),
    },
    {
      title: 'Deskripsi',
      dataIndex: 'deskripsi',
      key: 'deskripsi',
      ellipsis: true,
      render: (val: string) => (
        <Tooltip title={val}>
          <Text type="secondary" className="text-sm">{val}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Masa Manfaat',
      dataIndex: 'masaManfaatBulan',
      key: 'masaManfaatBulan',
      width: 150,
      align: 'center',
      render: (val: number | undefined) => {
        const bln = val !== undefined ? val : 48;
        if (bln === 0) {
          return <Tag color="default">Tidak Disusutkan</Tag>;
        }
        const thn = bln / 12;
        return (
          <Tag color="blue">
            {Number.isInteger(thn) ? `${thn} Tahun` : `${bln} Bulan`} ({bln} bln)
          </Tag>
        );
      },
    },
    {
      title: 'Dibuat',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 130,
      align: 'center',
      sorter: (a, b) => dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix(),
      render: (val: string) => (
        <Tag color="blue" className="font-mono text-xs">
          {dayjs(val).format('DD MMM YYYY')}
        </Tag>
      ),
    },
    {
      title: 'Aksi',
      key: 'aksi',
      width: 100,
      align: 'center',
      render: (_: any, record: KategoriAset) => renderActions(record),
    },
  ];

  const satuanColumns: ColumnsType<SatuanBarang> = [
    {
      title: 'No',
      key: 'no',
      width: 60,
      align: 'center',
      render: (_: any, __: any, index: number) => (
        <Text type="secondary" className="text-xs font-medium">{index + 1}</Text>
      ),
    },
    {
      title: 'Nama Satuan',
      dataIndex: 'namaSatuan',
      key: 'namaSatuan',
      sorter: (a, b) => a.namaSatuan.localeCompare(b.namaSatuan),
      render: (val: string) => (
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
          <Text strong>{val}</Text>
        </div>
      ),
    },
    {
      title: 'Keterangan',
      dataIndex: 'keterangan',
      key: 'keterangan',
      ellipsis: true,
      render: (val: string) => (
        <Tooltip title={val}>
          <Text type="secondary" className="text-sm">{val}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Dibuat',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 130,
      align: 'center',
      sorter: (a, b) => dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix(),
      render: (val: string) => (
        <Tag color="green" className="font-mono text-xs">
          {dayjs(val).format('DD MMM YYYY')}
        </Tag>
      ),
    },
    {
      title: 'Aksi',
      key: 'aksi',
      width: 100,
      align: 'center',
      render: (_: any, record: SatuanBarang) => renderActions(record),
    },
  ];

  const penanggungJawabColumns: ColumnsType<PenanggungJawab> = [
    {
      title: 'No',
      key: 'no',
      width: 60,
      align: 'center',
      render: (_: any, __: any, index: number) => (
        <Text type="secondary" className="text-xs font-medium">{index + 1}</Text>
      ),
    },
    {
      title: 'NIP',
      dataIndex: 'nip',
      key: 'nip',
      width: 185,
      render: (val: string) => (
        <Text className="font-mono text-xs tracking-wide">{val}</Text>
      ),
    },
    {
      title: 'Nama Lengkap',
      dataIndex: 'namaLengkap',
      key: 'namaLengkap',
      sorter: (a, b) => a.namaLengkap.localeCompare(b.namaLengkap),
      render: (val: string) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-purple-100 border border-purple-300 flex items-center justify-center flex-shrink-0">
            <UserOutlined className="text-purple-600 text-xs" />
          </div>
          <Text strong>{val}</Text>
        </div>
      ),
    },
    {
      title: 'Jabatan',
      dataIndex: 'jabatan',
      key: 'jabatan',
      render: (val: string) => (
        <Tag color="purple" className="text-xs">{val}</Tag>
      ),
    },
    {
      title: 'No. HP',
      dataIndex: 'noHp',
      key: 'noHp',
      width: 140,
      render: (val: string) => (
        <Text className="font-mono text-sm text-gray-600">{val}</Text>
      ),
    },
    {
      title: 'Aksi',
      key: 'aksi',
      width: 100,
      align: 'center',
      render: (_: any, record: PenanggungJawab) => renderActions(record),
    },
  ];

  const columnMap: Record<TabKey, ColumnsType<any>> = {
    kategori: kategoriColumns,
    satuan: satuanColumns,
    penanggung_jawab: penanggungJawabColumns,
  };

  // ── Modal Form Fields ────────────────────────────────────────────────────────
  const renderModalForm = () => {
    switch (activeTab) {
      case 'kategori':
        return (
          <>
            <Form.Item
              name="namaKategori"
              label="Nama Kategori"
              rules={[
                { required: true, message: 'Nama kategori wajib diisi.' },
                { min: 3, message: 'Nama kategori minimal 3 karakter.' },
                { max: 100, message: 'Nama kategori maksimal 100 karakter.' },
              ]}
            >
              <Input
                placeholder="Contoh: Elektronik, Furnitur, Kendaraan..."
                prefix={<AppstoreOutlined className="text-gray-400" />}
                allowClear
              />
            </Form.Item>
            <Form.Item
              name="masaManfaatBulan"
              label="Masa Manfaat Ekonomis (Standar Depresiasi)"
              rules={[{ required: true, message: 'Pilih masa manfaat kategori' }]}
            >
              <Select
                placeholder="Pilih masa manfaat..."
                options={[
                  { label: 'Tidak Disusutkan (0 bln) — Tanah', value: 0 },
                  { label: '2 Tahun (24 bln) — Peralatan Ringan', value: 24 },
                  { label: '4 Tahun (48 bln) — Elektronik & Komputer/TIK', value: 48 },
                  { label: '5 Tahun (60 bln) — Mebel, Alat Mengajar & Seni', value: 60 },
                  { label: '8 Tahun (96 bln) — Mesin Bengkel & Kendaraan', value: 96 },
                  { label: '10 Tahun (120 bln) — Peralatan Berat', value: 120 },
                  { label: '20 Tahun (240 bln) — Gedung & Bangunan', value: 240 },
                ]}
              />
            </Form.Item>
            <Form.Item
              name="deskripsi"
              label="Deskripsi"
              rules={[
                { required: true, message: 'Deskripsi wajib diisi.' },
                { max: 255, message: 'Deskripsi maksimal 255 karakter.' },
              ]}
            >
              <TextArea
                placeholder="Tuliskan deskripsi singkat tentang kategori aset ini..."
                rows={3}
                showCount
                maxLength={255}
              />
            </Form.Item>
          </>
        );

      case 'satuan':
        return (
          <>
            <Form.Item
              name="namaSatuan"
              label="Nama Satuan"
              rules={[
                { required: true, message: 'Nama satuan wajib diisi.' },
                { min: 2, message: 'Nama satuan minimal 2 karakter.' },
                { max: 50, message: 'Nama satuan maksimal 50 karakter.' },
              ]}
            >
              <Input
                placeholder="Contoh: Unit, Set, Buah, Rim..."
                prefix={<ShoppingOutlined className="text-gray-400" />}
                allowClear
              />
            </Form.Item>
            <Form.Item
              name="keterangan"
              label="Keterangan"
              rules={[
                { required: true, message: 'Keterangan wajib diisi.' },
                { max: 255, message: 'Keterangan maksimal 255 karakter.' },
              ]}
            >
              <TextArea
                placeholder="Tuliskan keterangan penggunaan satuan ini..."
                rows={3}
                showCount
                maxLength={255}
              />
            </Form.Item>
          </>
        );

      case 'penanggung_jawab':
        return (
          <>
            <Row gutter={16}>
              <Col span={24}>
                <Form.Item
                  name="nip"
                  label="NIP"
                  rules={[
                    { required: true, message: 'NIP wajib diisi.' },
                    { pattern: /^\d{18}$/, message: 'NIP harus 18 digit angka.' },
                  ]}
                >
                  <Input
                    placeholder="Masukkan 18 digit NIP"
                    maxLength={18}
                    className="font-mono"
                    allowClear
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="namaLengkap"
                  label="Nama Lengkap"
                  rules={[
                    { required: true, message: 'Nama lengkap wajib diisi.' },
                    { min: 3, message: 'Nama minimal 3 karakter.' },
                    { max: 100, message: 'Nama maksimal 100 karakter.' },
                  ]}
                >
                  <Input
                    placeholder="Contoh: Budi Santoso, S.Pd."
                    prefix={<UserOutlined className="text-gray-400" />}
                    allowClear
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="jabatan"
                  label="Jabatan"
                  rules={[
                    { required: true, message: 'Jabatan wajib diisi.' },
                    { max: 100, message: 'Jabatan maksimal 100 karakter.' },
                  ]}
                >
                  <Input
                    placeholder="Contoh: Kepala Sekolah"
                    allowClear
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="noHp"
                  label="No. HP"
                  rules={[
                    { required: true, message: 'No. HP wajib diisi.' },
                    {
                      pattern: /^(\+62|62|0)8[1-9][0-9]{6,10}$/,
                      message: 'Format nomor HP tidak valid.',
                    },
                  ]}
                >
                  <Input
                    placeholder="Contoh: 081234567890"
                    className="font-mono"
                    maxLength={15}
                    allowClear
                  />
                </Form.Item>
              </Col>
            </Row>
          </>
        );

      default:
        return null;
    }
  };

  // ── Tab Icons ─────────────────────────────────────────────────────────────────
  const tabItems = [
    {
      key: 'kategori',
      label: (
        <span className="flex items-center gap-1.5 px-1">
          <AppstoreOutlined />
          Kategori Aset
          <Badge
            count={activeTab === 'kategori' ? dataList.length : dummyKategori.length}
            size="small"
            style={{ backgroundColor: '#1677ff' }}
          />
        </span>
      ),
    },
    {
      key: 'satuan',
      label: (
        <span className="flex items-center gap-1.5 px-1">
          <ShoppingOutlined />
          Satuan Barang
          <Badge
            count={activeTab === 'satuan' ? dataList.length : dummySatuan.length}
            size="small"
            style={{ backgroundColor: '#52c41a' }}
          />
        </span>
      ),
    },
    {
      key: 'penanggung_jawab',
      label: (
        <span className="flex items-center gap-1.5 px-1">
          <UserOutlined />
          Penanggung Jawab
          <Badge
            count={activeTab === 'penanggung_jawab' ? dataList.length : dummyPenanggungJawab.length}
            size="small"
            style={{ backgroundColor: '#722ed1' }}
          />
        </span>
      ),
    },
  ];

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div>
      {/* Page Header */}
      <div className="mb-6">
        <Title level={3} className="!mb-1 !text-gray-800">
          Data Master
        </Title>
        <Text type="secondary" className="text-sm">
          Manajemen data referensi sistem aset — Kategori, Satuan, dan Penanggung Jawab.
        </Text>
      </div>

      {/* Main Card */}
      <Card
        className="shadow-md rounded-xl border border-gray-100"
        bodyStyle={{ padding: 0 }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          type="card"
          className="data-master-tabs"
          style={{ padding: '0' }}
          tabBarStyle={{
            marginBottom: 0,
            paddingLeft: 16,
            paddingRight: 16,
            paddingTop: 12,
            background: '#fafafa',
            borderBottom: '1px solid #f0f0f0',
          }}
          items={tabItems.map((tab) => ({
            key: tab.key,
            label: tab.label,
            children: (
              <div className="p-6">
                {/* Tab Content Header */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
                  <div>
                    <Title level={5} className="!mb-1 !text-gray-700">
                      {tabMeta[activeTab].title}
                    </Title>
                    <Text type="secondary" className="text-sm leading-relaxed">
                      {tabMeta[activeTab].description}
                    </Text>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Tooltip title="Muat ulang data">
                      <Button
                        icon={<ReloadOutlined />}
                        onClick={() => fetchData(activeTab)}
                        loading={isLoading}
                        className="border-gray-300 text-gray-600 hover:border-blue-400 hover:text-blue-500"
                      />
                    </Tooltip>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={handleOpenAdd}
                      className="bg-blue-600 hover:bg-blue-700 border-blue-600 shadow-sm"
                    >
                      {tabMeta[activeTab].addLabel}
                    </Button>
                  </div>
                </div>

                <Divider className="!mt-0 !mb-4" />

                {/* Search Bar */}
                <div className="mb-4">
                  <Input
                    prefix={<SearchOutlined className="text-gray-400" />}
                    placeholder={`Cari data ${tabMeta[activeTab].title.toLowerCase()}...`}
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    allowClear
                    className="max-w-xs"
                  />
                </div>

                {/* Data Table */}
                <Table
                  columns={columnMap[activeTab]}
                  dataSource={filteredData}
                  rowKey="id"
                  loading={isLoading}
                  bordered={false}
                  size="middle"
                  pagination={{
                    pageSize: 10,
                    showSizeChanger: true,
                    pageSizeOptions: ['5', '10', '25', '50'],
                    showTotal: (total, range) =>
                      `${range[0]}-${range[1]} dari ${total} data`,
                    className: 'pr-0',
                  }}
                  scroll={{ x: 'max-content' }}
                  rowClassName={(_, index) =>
                    index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                  }
                  className="rounded-lg border border-gray-100 overflow-hidden"
                  locale={{
                    emptyText: (
                      <div className="py-12 text-center">
                        <div className="text-4xl mb-3">📭</div>
                        <Text type="secondary">
                          {searchText
                            ? `Tidak ada data yang cocok dengan pencarian "${searchText}"`
                            : 'Belum ada data. Klik tombol Tambah untuk menambahkan.'}
                        </Text>
                      </div>
                    ),
                  }}
                />
              </div>
            ),
          }))}
        />
      </Card>

      {/* Add / Edit Modal */}
      <Modal
        title={
          <div className="flex items-center gap-3 pb-2">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm
                ${activeTab === 'kategori' ? 'bg-blue-500' : activeTab === 'satuan' ? 'bg-green-500' : 'bg-purple-500'}`}
            >
              {activeTab === 'kategori' ? (
                <AppstoreOutlined />
              ) : activeTab === 'satuan' ? (
                <ShoppingOutlined />
              ) : (
                <UserOutlined />
              )}
            </div>
            <div>
              <div className="font-semibold text-gray-800 text-base leading-tight">
                {editRecord ? 'Edit' : 'Tambah'} {tabMeta[activeTab].title}
              </div>
              <div className="text-xs text-gray-400 font-normal leading-tight">
                {editRecord
                  ? 'Perbarui informasi data yang sudah ada.'
                  : 'Isi formulir berikut untuk menambahkan data baru.'}
              </div>
            </div>
          </div>
        }
        open={isModalVisible}
        onCancel={handleModalClose}
        footer={null}
        width={activeTab === 'penanggung_jawab' ? 560 : 480}
        destroyOnClose
        maskClosable={false}
        centered
        className="data-master-modal"
      >
        <Divider className="!mt-0 !mb-5" />

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark="optional"
          size="middle"
        >
          {renderModalForm()}

          <Divider className="!mb-4" />

          <div className="flex justify-end gap-2">
            <Button onClick={handleModalClose} disabled={isLoading}>
              Batal
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={isLoading}
              icon={editRecord ? <EditOutlined /> : <PlusOutlined />}
              className={
                activeTab === 'kategori'
                  ? 'bg-blue-600 hover:bg-blue-700 border-blue-600'
                  : activeTab === 'satuan'
                  ? 'bg-green-600 hover:bg-green-700 border-green-600'
                  : 'bg-purple-600 hover:bg-purple-700 border-purple-600'
              }
            >
              {editRecord ? 'Simpan Perubahan' : 'Simpan Data'}
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default DataMaster;
