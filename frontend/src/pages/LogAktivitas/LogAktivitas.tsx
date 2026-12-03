import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Table,
  Tag,
  Input,
  Select,
  Button,
  Space,
  Typography,
  message,
} from 'antd';
import {
  HistoryOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import api from '../../api';

const { Text } = Typography;

interface ActivityLogRow {
  id: number;
  userId?: number | null;
  username: string;
  namaUser: string;
  role: string;
  aksi: string;
  modul: string;
  detail: string;
  createdAt: string;
}

const aksiColor: Record<string, string> = {
  LOGIN: 'cyan',
  TAMBAH: 'green',
  UBAH: 'blue',
  HAPUS: 'red',
  LAPOR: 'orange',
  PINJAM: 'purple',
  KEMBALI: 'geekblue',
  'STOK MASUK': 'green',
  'STOK KELUAR': 'volcano',
  AI: 'gold',
};

const roleColor: Record<string, string> = {
  ADMIN: 'red',
  OPERATOR: 'blue',
  TEKNISI: 'orange',
  VIEWER: 'green',
  SYSTEM: 'default',
};

const LogAktivitas: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLogRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filterModul, setFilterModul] = useState<string | undefined>(undefined);
  const [filterAksi, setFilterAksi] = useState<string | undefined>(undefined);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (filterModul) params.modul = filterModul;
      if (filterAksi) params.aksi = filterAksi;
      if (searchText.trim()) params.search = searchText.trim();

      const res = await api.get('/api/audit-log', { params });
      setLogs(res.data || []);
    } catch {
      message.error('Gagal memuat log aktivitas pengguna.');
    } finally {
      setLoading(false);
    }
  }, [filterModul, filterAksi, searchText]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const columns: ColumnsType<ActivityLogRow> = [
    {
      title: 'Waktu',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 170,
      render: (val: string) => (
        <Text style={{ fontSize: 12.5, color: '#475569' }}>
          {dayjs(val).format('DD MMM YYYY HH:mm:ss')}
        </Text>
      ),
    },
    {
      title: 'Pengguna',
      key: 'pengguna',
      width: 210,
      render: (_: unknown, record: ActivityLogRow) => (
        <div>
          <div style={{ fontWeight: 600, fontSize: 13, color: '#0f172a' }}>
            {record.namaUser}
          </div>
          <Space size={6} style={{ marginTop: 2 }}>
            <Text type="secondary" style={{ fontSize: 11.5 }}>
              @{record.username}
            </Text>
            <Tag
              color={roleColor[record.role] || 'default'}
              style={{ fontSize: 10, lineHeight: '16px', padding: '0 6px', margin: 0 }}
            >
              {record.role}
            </Tag>
          </Space>
        </div>
      ),
    },
    {
      title: 'Aksi',
      dataIndex: 'aksi',
      key: 'aksi',
      width: 120,
      align: 'center',
      render: (val: string) => (
        <Tag color={aksiColor[val] || 'default'} style={{ fontWeight: 600, margin: 0 }}>
          {val}
        </Tag>
      ),
    },
    {
      title: 'Modul',
      dataIndex: 'modul',
      key: 'modul',
      width: 150,
      render: (val: string) => (
        <Text strong style={{ fontSize: 12.5, color: '#1e3a8a' }}>
          {val}
        </Text>
      ),
    },
    {
      title: 'Keterangan Aktivitas',
      dataIndex: 'detail',
      key: 'detail',
      render: (val: string) => (
        <Text style={{ fontSize: 13, color: '#334155' }}>{val}</Text>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Log Aktivitas Pengguna</h2>
        <p>Rekam jejak otomatis aktivitas login, perubahan, dan penghapusan data oleh setiap pengguna</p>
      </div>

      <Card>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <Space wrap size={10}>
            <Input
              placeholder="Cari nama, username, atau detail..."
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              style={{ width: 250 }}
            />
            <Select
              placeholder="Filter Modul"
              allowClear
              value={filterModul}
              onChange={setFilterModul}
              style={{ width: 170 }}
              options={[
                'Autentikasi',
                'Aset Tetap',
                'BHP',
                'Pengadaan',
                'Peminjaman',
                'Pemeliharaan',
                'Gedung & Ruangan',
                'Data Master',
                'Manajemen User',
                'Profil',
              ].map((m) => ({ label: m, value: m }))}
            />
            <Select
              placeholder="Filter Aksi"
              allowClear
              value={filterAksi}
              onChange={setFilterAksi}
              style={{ width: 150 }}
              options={[
                'LOGIN',
                'TAMBAH',
                'UBAH',
                'HAPUS',
                'LAPOR',
                'PINJAM',
                'KEMBALI',
                'STOK MASUK',
                'STOK KELUAR',
              ].map((a) => ({ label: a, value: a }))}
            />
          </Space>

          <Button icon={<ReloadOutlined />} onClick={fetchLogs} loading={loading}>
            Muat Ulang
          </Button>
        </div>

        <Table<ActivityLogRow>
          columns={columns}
          dataSource={logs}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 15, showSizeChanger: false }}
          scroll={{ x: 760 }}
          size="middle"
          locale={{
            emptyText: (
              <div style={{ padding: '32px 0', color: '#94a3b8' }}>
                <HistoryOutlined style={{ fontSize: 28, display: 'block', marginBottom: 8 }} />
                Belum ada aktivitas yang tercatat
              </div>
            ),
          }}
        />
      </Card>
    </div>
  );
};

export default LogAktivitas;
