import React, { useState, useEffect } from 'react';
import api from '../../api';
import {
  Card,
  Tabs,
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Popconfirm,
  Tag,
  Space,
  Typography,
  Tooltip,
  message,
  Divider,
  Row,
  Col,
  Badge,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  HomeOutlined,
  AppstoreOutlined,
  ReloadOutlined,
  BankOutlined,
  TeamOutlined,
  PrinterOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import OfficialReportModal, { type PenanggungJawabSign } from '../../components/Report/OfficialReportModal';
import type { AsetExportRow } from '../../utils/exportExcel';

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { Option } = Select;
const { TextArea } = Input;

// ─── Types ───────────────────────────────────────────────────────────────────

interface Gedung {
  id: string;
  kodeGedung: string;
  namaGedung: string;
  jumlahLantai: number;
  luasM2: number;
  jumlahRuangan: number;
  alamat?: string;
}

interface Ruangan {
  id: string;
  kodeRuangan: string;
  namaRuangan: string;
  gedungId: string;
  namaGedung: string;
  tipe: 'Lab' | 'Kelas' | 'Gudang' | 'Kantor';
  kapasitas: number;
  penanggungJawabId: string;
  namaPenanggungJawab: string;
}

interface GedungOption {
  id: string;
  namaGedung: string;
  kodeGedung: string;
}

interface PjOption {
  id: string;
  nama: string;
  nip?: string;
  jabatan?: string;
}

// ─── Tipe Tag Color Map ───────────────────────────────────────────────────────

const tipeColorMap: Record<string, string> = {
  Lab: 'blue',
  Kelas: 'green',
  Gudang: 'orange',
  Kantor: 'purple',
};

// ─── Component ───────────────────────────────────────────────────────────────

const GedungRuangan: React.FC = () => {
  // ── State ──────────────────────────────────────────────────────────────────
  const [dataGedung, setDataGedung] = useState<Gedung[]>([]);
  const [dataRuangan, setDataRuangan] = useState<Ruangan[]>([]);
  const [gedungList, setGedungList] = useState<GedungOption[]>([]);
  const [pjList, setPjList] = useState<PjOption[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('gedung');
  const [editRecord, setEditRecord] = useState<Gedung | Ruangan | null>(null);
  const [form] = Form.useForm();
  const [kirModalOpen, setKirModalOpen] = useState<boolean>(false);
  const [kirAssets, setKirAssets] = useState<AsetExportRow[]>([]);
  const [kirRoomTitle, setKirRoomTitle] = useState<string>('');
  const [kirPj, setKirPj] = useState<PenanggungJawabSign | null>(null);
  const [kirLoadingId, setKirLoadingId] = useState<string | null>(null);

  const handleOpenKir = async (record: Ruangan) => {
    setKirLoadingId(record.id);
    try {
      const res = await api.get('/api/aset-tetap');
      const filtered: AsetExportRow[] = (res.data || [])
        .filter((a: any) => String(a.ruanganId) === String(record.id))
        .map((a: any) => ({
          kodeBarang: a.kode,
          namaAset: a.nama,
          kategoriNama: a.kategori?.nama || '-',
          ruanganNama: a.ruangan?.nama || record.namaRuangan,
          tanggalPengadaan: a.tglPengadaan,
          harga: a.harga || 0,
          kondisi: a.kondisi || 'Baik',
          sumberDana: 'BOS / APBD',
        }));

      const pj = pjList.find((p) => String(p.id) === String(record.penanggungJawabId));
      setKirAssets(filtered);
      setKirRoomTitle(record.namaRuangan);
      setKirPj(
        pj
          ? { nama: pj.nama, nip: pj.nip, jabatan: pj.jabatan }
          : record.namaPenanggungJawab && record.namaPenanggungJawab !== '-'
            ? { nama: record.namaPenanggungJawab }
            : null,
      );
      setKirModalOpen(true);
    } catch {
      message.error('Gagal memuat data aset ruangan untuk KIR.');
    } finally {
      setKirLoadingId(null);
    }
  };

  // ── Lifecycle ──────────────────────────────────────────────────────────────
  useEffect(() => {
    fetchGedung();
    fetchGedungList();
    fetchPjList();
  }, []);

  useEffect(() => {
    if (activeTab === 'ruangan') {
      fetchRuangan();
    }
  }, [activeTab]);

  // ── Data Fetchers ──────────────────────────────────────────────────────────

  /**
   * Fetch all Gedung records from the API.
   * TODO: Replace with actual API call, e.g. GET /api/gedung
   */
  const fetchGedung = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/gedung');
      const mapped: Gedung[] = (res.data || []).map((g: any) => ({
        id: String(g.id),
        kodeGedung: g.kode,
        namaGedung: g.nama,
        jumlahLantai: g.jumlahLantai,
        luasM2: g.luas,
        jumlahRuangan: g.ruangan?.length || 0,
        alamat: g.nama,
      }));
      setDataGedung(mapped);
    } catch (err) {
      message.error('Gagal memuat data gedung.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Fetch all Ruangan records from the API.
   */
  const fetchRuangan = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/ruangan');
      const mapped: Ruangan[] = (res.data || []).map((r: any) => ({
        id: String(r.id),
        kodeRuangan: r.kode,
        namaRuangan: r.nama,
        gedungId: String(r.gedungId),
        namaGedung: r.gedung?.nama || '-',
        tipe: r.tipe,
        kapasitas: r.kapasitas,
        penanggungJawabId: String(r.penanggungJawabId || ''),
        namaPenanggungJawab: r.penanggungJawab?.nama || '-',
      }));
      setDataRuangan(mapped);
    } catch (err) {
      message.error('Gagal memuat data ruangan.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Fetch list of Gedung for dropdown/select options.
   */
  const fetchGedungList = async (): Promise<void> => {
    try {
      const res = await api.get('/api/gedung');
      setGedungList(
        (res.data || []).map((g: any) => ({
          id: String(g.id),
          kodeGedung: g.kode,
          namaGedung: g.nama,
        }))
      );
    } catch (err) {
      message.error('Gagal memuat daftar gedung.');
    }
  };

  /**
   * Fetch list of Penanggung Jawab (staff) for dropdown/select options.
   */
  const fetchPjList = async (): Promise<void> => {
    try {
      const res = await api.get('/api/master/penanggung-jawab');
      setPjList(
        (res.data || []).map((p: any) => ({
          id: String(p.id),
          nama: p.nama,
          nip: p.nip,
          jabatan: p.jabatan,
        }))
      );
    } catch (err) {
      message.error('Gagal memuat daftar penanggung jawab.');
    }
  };

  // ── Modal Handlers ─────────────────────────────────────────────────────────

  const openAddModal = (): void => {
    setEditRecord(null);
    form.resetFields();
    setIsModalVisible(true);
  };

  const openEditModal = (record: Gedung | Ruangan): void => {
    setEditRecord(record);
    if (activeTab === 'gedung') {
      const g = record as Gedung;
      form.setFieldsValue({
        kodeGedung: g.kodeGedung,
        namaGedung: g.namaGedung,
        jumlahLantai: g.jumlahLantai,
        luasM2: g.luasM2,
        alamat: g.alamat,
      });
    } else {
      const r = record as Ruangan;
      form.setFieldsValue({
        kodeRuangan: r.kodeRuangan,
        namaRuangan: r.namaRuangan,
        gedungId: r.gedungId,
        tipe: r.tipe,
        kapasitas: r.kapasitas,
        penanggungJawabId: r.penanggungJawabId,
      });
    }
    setIsModalVisible(true);
  };

  const handleModalCancel = (): void => {
    setIsModalVisible(false);
    setEditRecord(null);
    form.resetFields();
  };

  const handleFormSubmit = async (): Promise<void> => {
    try {
      const values = await form.validateFields();

      if (activeTab === 'gedung') {
        const payload = {
          kode: values.kodeGedung,
          nama: values.namaGedung,
          jumlahLantai: values.jumlahLantai,
          luas: values.luasM2,
        };
        if (editRecord) {
          await api.put(`/api/gedung/${editRecord.id}`, payload);
          message.success('Data gedung berhasil diperbarui.');
        } else {
          await api.post('/api/gedung', payload);
          message.success('Data gedung berhasil ditambahkan.');
        }
        fetchGedung();
        fetchGedungList();
      } else {
        const payload = {
          kode: values.kodeRuangan,
          nama: values.namaRuangan,
          gedungId: Number(values.gedungId),
          tipe: values.tipe,
          kapasitas: Number(values.kapasitas),
          penanggungJawabId: values.penanggungJawabId ? Number(values.penanggungJawabId) : null,
        };
        if (editRecord) {
          await api.put(`/api/ruangan/${editRecord.id}`, payload);
          message.success('Data ruangan berhasil diperbarui.');
        } else {
          await api.post('/api/ruangan', payload);
          message.success('Data ruangan berhasil ditambahkan.');
        }
        fetchRuangan();
      }

      handleModalCancel();
    } catch (err) {
      // Validation error or API error
    }
  };

  // ── Delete Handlers ────────────────────────────────────────────────────────

  const handleDeleteGedung = async (id: string): Promise<void> => {
    try {
      await api.delete(`/api/gedung/${id}`);
      message.success('Gedung berhasil dihapus.');
      fetchGedung();
      fetchGedungList();
    } catch (err) {
      message.error('Gagal menghapus gedung.');
    }
  };

  const handleDeleteRuangan = async (id: string): Promise<void> => {
    try {
      await api.delete(`/api/ruangan/${id}`);
      message.success('Ruangan berhasil dihapus.');
      fetchRuangan();
    } catch (err) {
      message.error('Gagal menghapus ruangan.');
    }
  };

  // ── Table Columns — Gedung ─────────────────────────────────────────────────

  const columnsGedung: ColumnsType<Gedung> = [
    {
      title: 'No',
      key: 'no',
      width: 60,
      align: 'center',
      render: (_: unknown, __: Gedung, index: number) => (
        <Text type="secondary">{index + 1}</Text>
      ),
    },
    {
      title: 'Kode Gedung',
      dataIndex: 'kodeGedung',
      key: 'kodeGedung',
      width: 130,
      render: (val: string) => (
        <Tag color="geekblue" style={{ fontWeight: 600, letterSpacing: '0.5px' }}>
          {val}
        </Tag>
      ),
    },
    {
      title: 'Nama Gedung',
      dataIndex: 'namaGedung',
      key: 'namaGedung',
      render: (val: string) => (
        <Space>
          <BankOutlined style={{ color: '#1677ff' }} />
          <Text strong>{val}</Text>
        </Space>
      ),
    },
    {
      title: 'Jumlah Lantai',
      dataIndex: 'jumlahLantai',
      key: 'jumlahLantai',
      width: 130,
      align: 'center',
      render: (val: number) => (
        <Badge
          count={val}
          style={{ backgroundColor: '#52c41a', fontSize: 13 }}
          overflowCount={99}
        />
      ),
    },
    {
      title: 'Luas (m²)',
      dataIndex: 'luasM2',
      key: 'luasM2',
      width: 120,
      align: 'right',
      render: (val: number) => (
        <Text>{val.toLocaleString('id-ID')} m²</Text>
      ),
    },
    {
      title: 'Jumlah Ruangan',
      dataIndex: 'jumlahRuangan',
      key: 'jumlahRuangan',
      width: 150,
      align: 'center',
      render: (val: number) => (
        <Tag color="cyan" style={{ fontWeight: 600 }}>
          {val} Ruangan
        </Tag>
      ),
    },
    {
      title: 'Aksi',
      key: 'aksi',
      width: 120,
      align: 'center',
      render: (_: unknown, record: Gedung) => (
        <Space size="small">
          <Tooltip title="Edit Gedung">
            <Button
              type="primary"
              size="small"
              icon={<EditOutlined />}
              onClick={() => openEditModal(record)}
              style={{ backgroundColor: '#faad14', borderColor: '#faad14' }}
            />
          </Tooltip>
          <Popconfirm
            title="Hapus Gedung"
            description={
              <>
                Yakin ingin menghapus gedung{' '}
                <Text strong>{record.namaGedung}</Text>?
                <br />
                <Text type="danger" style={{ fontSize: 12 }}>
                  Seluruh data ruangan di gedung ini akan terdampak.
                </Text>
              </>
            }
            onConfirm={() => handleDeleteGedung(record.id)}
            okText="Ya, Hapus"
            cancelText="Batal"
            okButtonProps={{ danger: true }}
            placement="topRight"
          >
            <Tooltip title="Hapus Gedung">
              <Button
                type="primary"
                danger
                size="small"
                icon={<DeleteOutlined />}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // ── Table Columns — Ruangan ────────────────────────────────────────────────

  const columnsRuangan: ColumnsType<Ruangan> = [
    {
      title: 'No',
      key: 'no',
      width: 60,
      align: 'center',
      render: (_: unknown, __: Ruangan, index: number) => (
        <Text type="secondary">{index + 1}</Text>
      ),
    },
    {
      title: 'Kode Ruangan',
      dataIndex: 'kodeRuangan',
      key: 'kodeRuangan',
      width: 140,
      render: (val: string) => (
        <Tag color="purple" style={{ fontWeight: 600, letterSpacing: '0.5px' }}>
          {val}
        </Tag>
      ),
    },
    {
      title: 'Nama Ruangan',
      dataIndex: 'namaRuangan',
      key: 'namaRuangan',
      render: (val: string) => (
        <Space>
          <AppstoreOutlined style={{ color: '#722ed1' }} />
          <Text strong>{val}</Text>
        </Space>
      ),
    },
    {
      title: 'Gedung',
      dataIndex: 'namaGedung',
      key: 'namaGedung',
      render: (val: string) => (
        <Space size={4}>
          <HomeOutlined style={{ color: '#1677ff' }} />
          <Text>{val}</Text>
        </Space>
      ),
    },
    {
      title: 'Tipe',
      dataIndex: 'tipe',
      key: 'tipe',
      width: 110,
      align: 'center',
      filters: [
        { text: 'Lab', value: 'Lab' },
        { text: 'Kelas', value: 'Kelas' },
        { text: 'Gudang', value: 'Gudang' },
        { text: 'Kantor', value: 'Kantor' },
      ],
      onFilter: (value: unknown, record: Ruangan) => record.tipe === value,
      render: (val: string) => (
        <Tag
          color={tipeColorMap[val] ?? 'default'}
          style={{ fontWeight: 600, minWidth: 70, textAlign: 'center' }}
        >
          {val}
        </Tag>
      ),
    },
    {
      title: 'Kapasitas',
      dataIndex: 'kapasitas',
      key: 'kapasitas',
      width: 110,
      align: 'center',
      render: (val: number) =>
        val > 0 ? (
          <Space size={4}>
            <TeamOutlined style={{ color: '#52c41a' }} />
            <Text>{val} org</Text>
          </Space>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: 'Penanggung Jawab',
      dataIndex: 'namaPenanggungJawab',
      key: 'namaPenanggungJawab',
      render: (val: string) => <Text>{val}</Text>,
    },
    {
      title: 'Aksi',
      key: 'aksi',
      width: 155,
      align: 'center',
      render: (_: unknown, record: Ruangan) => (
        <Space size="small">
          <Tooltip title="Cetak KIR (Kartu Inventaris Ruangan)">
            <Button
              size="small"
              icon={<PrinterOutlined />}
              loading={kirLoadingId === record.id}
              onClick={() => handleOpenKir(record)}
              style={{ color: '#1e3a8a', borderColor: '#bfdbfe', background: '#eff6ff' }}
            />
          </Tooltip>
          <Tooltip title="Edit Ruangan">
            <Button
              type="primary"
              size="small"
              icon={<EditOutlined />}
              onClick={() => openEditModal(record)}
              style={{ backgroundColor: '#faad14', borderColor: '#faad14' }}
            />
          </Tooltip>
          <Popconfirm
            title="Hapus Ruangan"
            description={
              <>
                Yakin ingin menghapus ruangan{' '}
                <Text strong>{record.namaRuangan}</Text>?
              </>
            }
            onConfirm={() => handleDeleteRuangan(record.id)}
            okText="Ya, Hapus"
            cancelText="Batal"
            okButtonProps={{ danger: true }}
            placement="topRight"
          >
            <Tooltip title="Hapus Ruangan">
              <Button
                type="primary"
                danger
                size="small"
                icon={<DeleteOutlined />}
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // ── Tab Change ─────────────────────────────────────────────────────────────

  const handleTabChange = (key: string): void => {
    setActiveTab(key);
    setEditRecord(null);
    form.resetFields();
    setIsModalVisible(false);
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* ── Page Header ── */}
      <div className="mb-6">
        <Title level={3} style={{ margin: 0, color: '#1d2b45' }}>
          <HomeOutlined className="mr-2" />
          Manajemen Gedung &amp; Ruangan
        </Title>
        <Text type="secondary">
          Kelola data gedung dan ruangan di lingkungan SMK Negeri 1 Simpang Pematang
        </Text>
      </div>

      {/* ── Main Card ── */}
      <Card
        bordered={false}
        style={{ borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}
        bodyStyle={{ padding: '0 0 24px 0' }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          size="large"
          tabBarStyle={{
            paddingLeft: 24,
            paddingRight: 24,
            borderBottom: '1px solid #f0f0f0',
            marginBottom: 0,
          }}
          tabBarExtraContent={
            <div style={{ paddingRight: 24, paddingBottom: 4 }}>
              <Space>
                <Tooltip title="Muat ulang data">
                  <Button
                    icon={<ReloadOutlined />}
                    onClick={activeTab === 'gedung' ? fetchGedung : fetchRuangan}
                    loading={isLoading}
                  >
                    Refresh
                  </Button>
                </Tooltip>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={openAddModal}
                  style={{
                    background: 'linear-gradient(135deg, #1677ff 0%, #0958d9 100%)',
                    border: 'none',
                    borderRadius: 8,
                    fontWeight: 600,
                  }}
                >
                  Tambah {activeTab === 'gedung' ? 'Gedung' : 'Ruangan'}
                </Button>
              </Space>
            </div>
          }
        >
          {/* ────────── Tab: Data Gedung ────────── */}
          <TabPane
            tab={
              <span style={{ fontWeight: 600 }}>
                <BankOutlined style={{ color: '#1677ff' }} />
                &nbsp;Data Gedung
              </span>
            }
            key="gedung"
          >
            <div className="px-6 pt-4">
              <Table<Gedung>
                rowKey="id"
                dataSource={dataGedung}
                columns={columnsGedung}
                loading={isLoading}
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showTotal: (total, range) =>
                    `${range[0]}-${range[1]} dari ${total} gedung`,
                  style: { paddingRight: 8 },
                }}
                scroll={{ x: 800 }}
                bordered={false}
                rowClassName={(_, index) =>
                  index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                }
                style={{ borderRadius: 8 }}
              />
            </div>
          </TabPane>

          {/* ────────── Tab: Data Ruangan ────────── */}
          <TabPane
            tab={
              <span style={{ fontWeight: 600 }}>
                <AppstoreOutlined style={{ color: '#722ed1' }} />
                &nbsp;Data Ruangan
              </span>
            }
            key="ruangan"
          >
            <div className="px-6 pt-4">
              <Table<Ruangan>
                rowKey="id"
                dataSource={dataRuangan}
                columns={columnsRuangan}
                loading={isLoading}
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showTotal: (total, range) =>
                    `${range[0]}-${range[1]} dari ${total} ruangan`,
                  style: { paddingRight: 8 },
                }}
                scroll={{ x: 1000 }}
                bordered={false}
                rowClassName={(_, index) =>
                  index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                }
                style={{ borderRadius: 8 }}
              />
            </div>
          </TabPane>
        </Tabs>
      </Card>

      {/* ────────── Modal Form ────────── */}
      <Modal
        open={isModalVisible}
        onCancel={handleModalCancel}
        onOk={handleFormSubmit}
        title={
          <Space>
            {activeTab === 'gedung' ? (
              <BankOutlined style={{ color: '#1677ff', fontSize: 18 }} />
            ) : (
              <AppstoreOutlined style={{ color: '#722ed1', fontSize: 18 }} />
            )}
            <span style={{ fontWeight: 700, fontSize: 16 }}>
              {editRecord
                ? `Edit ${activeTab === 'gedung' ? 'Gedung' : 'Ruangan'}`
                : `Tambah ${activeTab === 'gedung' ? 'Gedung' : 'Ruangan'} Baru`}
            </span>
          </Space>
        }
        okText={editRecord ? 'Simpan Perubahan' : 'Tambahkan'}
        cancelText="Batal"
        okButtonProps={{
          style: {
            background: 'linear-gradient(135deg, #1677ff 0%, #0958d9 100%)',
            border: 'none',
            fontWeight: 600,
          },
        }}
        width={620}
        destroyOnClose
        styles={{
          header: { borderBottom: '1px solid #f0f0f0', paddingBottom: 12 },
          body: { paddingTop: 16 },
        }}
      >
        <Divider style={{ margin: '0 0 20px 0' }} />

        <Form
          form={form}
          layout="vertical"
          requiredMark="optional"
          autoComplete="off"
        >
          {/* ── Gedung Form Fields ── */}
          {activeTab === 'gedung' && (
            <>
              <Row gutter={16}>
                <Col span={10}>
                  <Form.Item
                    name="kodeGedung"
                    label="Kode Gedung"
                    rules={[
                      { required: true, message: 'Kode gedung wajib diisi' },
                      { max: 20, message: 'Maksimal 20 karakter' },
                    ]}
                  >
                    <Input
                      placeholder="Contoh: GD-001"
                      style={{ textTransform: 'uppercase' }}
                    />
                  </Form.Item>
                </Col>
                <Col span={14}>
                  <Form.Item
                    name="namaGedung"
                    label="Nama Gedung"
                    rules={[
                      { required: true, message: 'Nama gedung wajib diisi' },
                    ]}
                  >
                    <Input placeholder="Contoh: Gedung Utama" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="jumlahLantai"
                    label="Jumlah Lantai"
                    rules={[
                      { required: true, message: 'Jumlah lantai wajib diisi' },
                    ]}
                  >
                    <InputNumber
                      min={1}
                      max={20}
                      placeholder="Contoh: 3"
                      style={{ width: '100%' }}
                      addonAfter="Lantai"
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="luasM2"
                    label="Luas (m²)"
                    rules={[
                      { required: true, message: 'Luas gedung wajib diisi' },
                    ]}
                  >
                    <InputNumber
                      min={1}
                      placeholder="Contoh: 1200"
                      style={{ width: '100%' }}
                      addonAfter="m²"
                      formatter={(val) =>
                        `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
                      }
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="alamat"
                label="Alamat / Lokasi Gedung"
              >
                <TextArea
                  rows={3}
                  placeholder="Contoh: Jl. Pendidikan No. 1, Simpang Pematang"
                  showCount
                  maxLength={200}
                />
              </Form.Item>
            </>
          )}

          {/* ── Ruangan Form Fields ── */}
          {activeTab === 'ruangan' && (
            <>
              <Row gutter={16}>
                <Col span={10}>
                  <Form.Item
                    name="kodeRuangan"
                    label="Kode Ruangan"
                    rules={[
                      { required: true, message: 'Kode ruangan wajib diisi' },
                      { max: 20, message: 'Maksimal 20 karakter' },
                    ]}
                  >
                    <Input
                      placeholder="Contoh: RG-001"
                      style={{ textTransform: 'uppercase' }}
                    />
                  </Form.Item>
                </Col>
                <Col span={14}>
                  <Form.Item
                    name="namaRuangan"
                    label="Nama Ruangan"
                    rules={[
                      { required: true, message: 'Nama ruangan wajib diisi' },
                    ]}
                  >
                    <Input placeholder="Contoh: Lab Komputer 1" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={14}>
                  <Form.Item
                    name="gedungId"
                    label="Gedung"
                    rules={[
                      { required: true, message: 'Gedung wajib dipilih' },
                    ]}
                  >
                    <Select
                      placeholder="Pilih gedung..."
                      showSearch
                      filterOption={(input, opt) =>
                        (opt?.children as unknown as string)
                          ?.toLowerCase()
                          .includes(input.toLowerCase())
                      }
                      suffixIcon={<BankOutlined />}
                    >
                      {gedungList.map((g) => (
                        <Option key={g.id} value={g.id}>
                          [{g.kodeGedung}] {g.namaGedung}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={10}>
                  <Form.Item
                    name="tipe"
                    label="Tipe Ruangan"
                    rules={[
                      { required: true, message: 'Tipe ruangan wajib dipilih' },
                    ]}
                  >
                    <Select placeholder="Pilih tipe...">
                      <Option value="Lab">
                        <Tag color="blue">Lab</Tag>
                      </Option>
                      <Option value="Kelas">
                        <Tag color="green">Kelas</Tag>
                      </Option>
                      <Option value="Gudang">
                        <Tag color="orange">Gudang</Tag>
                      </Option>
                      <Option value="Kantor">
                        <Tag color="purple">Kantor</Tag>
                      </Option>
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={10}>
                  <Form.Item
                    name="kapasitas"
                    label="Kapasitas (orang)"
                    rules={[
                      { required: true, message: 'Kapasitas wajib diisi' },
                    ]}
                  >
                    <InputNumber
                      min={0}
                      max={500}
                      placeholder="Contoh: 36"
                      style={{ width: '100%' }}
                      addonAfter="org"
                    />
                  </Form.Item>
                </Col>
                <Col span={14}>
                  <Form.Item
                    name="penanggungJawabId"
                    label="Penanggung Jawab"
                    rules={[
                      {
                        required: true,
                        message: 'Penanggung jawab wajib dipilih',
                      },
                    ]}
                  >
                    <Select
                      placeholder="Pilih penanggung jawab..."
                      showSearch
                      filterOption={(input, opt) =>
                        (opt?.children as unknown as string)
                          ?.toLowerCase()
                          .includes(input.toLowerCase())
                      }
                      suffixIcon={<TeamOutlined />}
                    >
                      {pjList.map((pj) => (
                        <Option key={pj.id} value={pj.id}>
                          {pj.nama}
                          {pj.jabatan && (
                            <Text type="secondary" style={{ fontSize: 12 }}>
                              {' '}— {pj.jabatan}
                            </Text>
                          )}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
              </Row>
            </>
          )}
        </Form>
      </Modal>

      <OfficialReportModal
        open={kirModalOpen}
        onClose={() => setKirModalOpen(false)}
        data={kirAssets}
        filterTitle={kirRoomTitle}
        reportType="KIR"
        penanggungJawab={kirPj}
      />
    </div>
  );
};

export default GedungRuangan;
