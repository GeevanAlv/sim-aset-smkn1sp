import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Tag,
  Space,
  Popconfirm,
  Switch,
  message,
  Typography,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  UserOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import api from '../../api';

const { Title, Text } = Typography;

const roleColors: Record<string, string> = {
  ADMIN: 'red',
  OPERATOR: 'blue',
  TEKNISI: 'orange',
  VIEWER: 'green',
};

const roleLabels: Record<string, string> = {
  ADMIN: 'Administrator',
  OPERATOR: 'Operator',
  TEKNISI: 'Teknisi',
  VIEWER: 'Viewer',
};

const ManajemenUser: React.FC = () => {
  const [dataList, setDataList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editRecord, setEditRecord] = useState<any>(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/auth/users');
      setDataList(res.data);
    } catch (err: any) {
      message.error('Gagal memuat data user');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (values: any) => {
    try {
      if (editRecord) {
        // Don't send password if empty (no change)
        if (!values.password) delete values.password;
        await api.put(`/api/auth/users/${editRecord.id}`, values);
        message.success('User berhasil diperbarui');
      } else {
        await api.post('/api/auth/register', values);
        message.success('User berhasil ditambahkan');
      }
      setIsModalVisible(false);
      form.resetFields();
      setEditRecord(null);
      fetchData();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Gagal menyimpan data user';
      message.error(msg);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/api/auth/users/${id}`);
      message.success('User berhasil dihapus');
      fetchData();
    } catch (err: any) {
      message.error('Gagal menghapus user');
    }
  };

  const handleToggleActive = async (record: any) => {
    try {
      await api.put(`/api/auth/users/${record.id}`, { isActive: !record.isActive });
      message.success(`User ${record.isActive ? 'dinonaktifkan' : 'diaktifkan'}`);
      fetchData();
    } catch {
      message.error('Gagal mengubah status user');
    }
  };

  const openEditModal = (record: any) => {
    setEditRecord(record);
    form.setFieldsValue({
      username: record.username,
      nama: record.nama,
      email: record.email,
      role: record.role,
      password: '', // don't prefill password
    });
    setIsModalVisible(true);
  };

  const openCreateModal = () => {
    setEditRecord(null);
    form.resetFields();
    setIsModalVisible(true);
  };

  const columns = [
    {
      title: 'No',
      key: 'no',
      width: 60,
      render: (_: any, __: any, index: number) => index + 1,
    },
    {
      title: 'Username',
      dataIndex: 'username',
      key: 'username',
      render: (text: string) => (
        <Space>
          <UserOutlined />
          <Text strong>{text}</Text>
        </Space>
      ),
    },
    {
      title: 'Nama Lengkap',
      dataIndex: 'nama',
      key: 'nama',
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      render: (text: string) => text || <Text type="secondary">-</Text>,
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => (
        <Tag color={roleColors[role] || 'default'}>{roleLabels[role] || role}</Tag>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive: boolean, record: any) => (
        <Switch
          checked={isActive}
          checkedChildren="Aktif"
          unCheckedChildren="Nonaktif"
          onChange={() => handleToggleActive(record)}
        />
      ),
    },
    {
      title: 'Aksi',
      key: 'action',
      width: 120,
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => openEditModal(record)}
            style={{ color: '#1a3a6b' }}
          />
          <Popconfirm
            title="Hapus user ini?"
            onConfirm={() => handleDelete(record.id)}
            okText="Ya"
            cancelText="Batal"
          >
            <Button type="text" icon={<DeleteOutlined />} danger />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card
        style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
        styles={{ body: { padding: '24px' } }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 24,
          }}
        >
          <div>
            <Title level={4} style={{ margin: 0, color: '#1a3a6b' }}>
              <UserOutlined /> Manajemen User
            </Title>
            <Text type="secondary">Kelola akun pengguna dan hak akses sistem</Text>
          </div>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchData}>
              Refresh
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
              Tambah User
            </Button>
          </Space>
        </div>

        {/* Role legend */}
        <div style={{ marginBottom: 16 }}>
          <Space wrap>
            <Text type="secondary" style={{ fontSize: 12 }}>Role:</Text>
            <Tag color="red">ADMIN – Full akses</Tag>
            <Tag color="blue">OPERATOR – Kelola data</Tag>
            <Tag color="orange">TEKNISI – Pemeliharaan</Tag>
            <Tag color="green">VIEWER – Lihat saja</Tag>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={dataList}
          rowKey="id"
          loading={isLoading}
          pagination={{ pageSize: 10 }}
          bordered
          size="middle"
        />
      </Card>

      {/* Modal Tambah/Edit */}
      <Modal
        title={editRecord ? 'Edit User' : 'Tambah User Baru'}
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          setEditRecord(null);
          form.resetFields();
        }}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          style={{ marginTop: 16 }}
        >
          <Form.Item
            name="username"
            label="Username"
            rules={[
              { required: true, message: 'Username wajib diisi' },
              { min: 3, message: 'Minimal 3 karakter' },
            ]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="Masukkan username"
              disabled={!!editRecord}
            />
          </Form.Item>

          <Form.Item
            name="password"
            label={editRecord ? 'Password (kosongkan jika tidak diubah)' : 'Password'}
            rules={editRecord ? [] : [
              { required: true, message: 'Password wajib diisi' },
              { min: 6, message: 'Minimal 6 karakter' },
            ]}
          >
            <Input.Password placeholder="Masukkan password" />
          </Form.Item>

          <Form.Item
            name="nama"
            label="Nama Lengkap"
            rules={[{ required: true, message: 'Nama wajib diisi' }]}
          >
            <Input placeholder="Masukkan nama lengkap" />
          </Form.Item>

          <Form.Item name="email" label="Email">
            <Input type="email" placeholder="contoh@email.com" />
          </Form.Item>

          <Form.Item
            name="role"
            label="Role / Hak Akses"
            rules={[{ required: true, message: 'Pilih role' }]}
            initialValue="OPERATOR"
          >
            <Select
              options={[
                { value: 'ADMIN', label: '🔴 Administrator – Full akses' },
                { value: 'OPERATOR', label: '🔵 Operator – Kelola data aset' },
                { value: 'TEKNISI', label: '🟠 Teknisi – Pemeliharaan' },
                { value: 'VIEWER', label: '🟢 Viewer – Lihat saja' },
              ]}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button
                onClick={() => {
                  setIsModalVisible(false);
                  setEditRecord(null);
                  form.resetFields();
                }}
              >
                Batal
              </Button>
              <Button type="primary" htmlType="submit">
                {editRecord ? 'Simpan Perubahan' : 'Tambah User'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ManajemenUser;
