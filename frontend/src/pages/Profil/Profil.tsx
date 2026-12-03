import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Form,
  Input,
  Button,
  Avatar,
  Tag,
  Typography,
  Divider,
  message,
} from 'antd';
import {
  UserOutlined,
  MailOutlined,
  LockOutlined,
  SaveOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import api from '../../api';
import { useAuth } from '../../contexts/AuthContext';

const { Title, Text } = Typography;

const roleMeta: Record<string, { label: string; color: string }> = {
  ADMIN: { label: 'Administrator', color: 'red' },
  OPERATOR: { label: 'Operator Sarpras', color: 'blue' },
  TEKNISI: { label: 'Teknisi Perawatan', color: 'orange' },
  VIEWER: { label: 'Kepala Sekolah / Viewer', color: 'green' },
};

const Profil: React.FC = () => {
  const { user, updateUserProfile } = useAuth();
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({
        username: user.username,
        nama: user.nama,
        email: user.email || '',
      });
    }
  }, [user, profileForm]);

  const handleSaveProfile = async (values: { nama: string; email?: string }) => {
    setSavingProfile(true);
    try {
      const res = await api.put('/api/auth/profile', {
        nama: values.nama,
        email: values.email || '',
      });
      updateUserProfile({
        nama: res.data?.nama || values.nama,
        email: res.data?.email ?? (values.email || null),
      });
      message.success('Profil Anda berhasil diperbarui.');
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Gagal memperbarui profil.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (values: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => {
    setSavingPassword(true);
    try {
      await api.put('/api/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      message.success('Password berhasil diubah. Gunakan password baru pada login berikutnya.');
      passwordForm.resetFields();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Gagal mengubah password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const currentRole = roleMeta[user?.role || 'OPERATOR'] || {
    label: user?.role || 'User',
    color: 'default',
  };

  return (
    <div>
      <div className="page-header">
        <h2>Profil &amp; Keamanan Akun</h2>
        <p>Kelola informasi pribadi dan ubah kata sandi akun Anda</p>
      </div>

      <Row gutter={[20, 20]}>
        {/* Informasi Profil */}
        <Col xs={24} lg={12}>
          <Card title="Informasi Profil Saya" style={{ height: '100%' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '12px 16px',
                background: '#f8fafc',
                borderRadius: 12,
                border: '1px solid #e2e8f0',
                marginBottom: 20,
              }}
            >
              <Avatar
                size={56}
                icon={<UserOutlined />}
                style={{
                  background: 'linear-gradient(135deg, #1e3a8a, #2563eb)',
                  flexShrink: 0,
                }}
              />
              <div style={{ minWidth: 0 }}>
                <Title level={5} style={{ margin: 0, color: '#0f172a' }}>
                  {user?.nama || 'Pengguna'}
                </Title>
                <Text type="secondary" style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>
                  @{user?.username || '-'}
                </Text>
                <Tag color={currentRole.color} style={{ margin: 0 }}>
                  {currentRole.label}
                </Tag>
              </div>
            </div>

            <Form form={profileForm} layout="vertical" onFinish={handleSaveProfile}>
              <Form.Item label="Username" name="username">
                <Input prefix={<UserOutlined />} disabled />
              </Form.Item>

              <Form.Item
                label="Nama Lengkap"
                name="nama"
                rules={[{ required: true, message: 'Nama lengkap wajib diisi' }]}
              >
                <Input prefix={<UserOutlined />} placeholder="Masukkan nama lengkap" />
              </Form.Item>

              <Form.Item
                label="Email"
                name="email"
                rules={[{ type: 'email', message: 'Format email tidak valid' }]}
              >
                <Input prefix={<MailOutlined />} placeholder="contoh@smkn1sp.sch.id" />
              </Form.Item>

              <Form.Item style={{ marginBottom: 0 }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  loading={savingProfile}
                >
                  Simpan Perubahan Profil
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </Col>

        {/* Ganti Password */}
        <Col xs={24} lg={12}>
          <Card title="Ganti Password" style={{ height: '100%' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 14px',
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: 10,
                marginBottom: 20,
              }}
            >
              <SafetyCertificateOutlined style={{ color: '#1e3a8a', fontSize: 18 }} />
              <Text style={{ fontSize: 12.5, color: '#1e3a8a' }}>
                Gunakan minimal 6 karakter dan jangan bagikan kata sandi Anda kepada orang lain.
              </Text>
            </div>

            <Form form={passwordForm} layout="vertical" onFinish={handleChangePassword}>
              <Form.Item
                label="Password Saat Ini"
                name="currentPassword"
                rules={[{ required: true, message: 'Masukkan password saat ini' }]}
              >
                <Input.Password
                  prefix={<LockOutlined />}
                  placeholder="Masukkan password yang sekarang dipakai"
                />
              </Form.Item>

              <Divider style={{ margin: '12px 0' }} />

              <Form.Item
                label="Password Baru"
                name="newPassword"
                rules={[
                  { required: true, message: 'Masukkan password baru' },
                  { min: 6, message: 'Password baru minimal 6 karakter' },
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined />}
                  placeholder="Minimal 6 karakter"
                />
              </Form.Item>

              <Form.Item
                label="Konfirmasi Password Baru"
                name="confirmPassword"
                dependencies={['newPassword']}
                rules={[
                  { required: true, message: 'Konfirmasi password baru' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('newPassword') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('Konfirmasi password tidak cocok'));
                    },
                  }),
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined />}
                  placeholder="Ulangi password baru"
                />
              </Form.Item>

              <Form.Item style={{ marginBottom: 0 }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<LockOutlined />}
                  loading={savingPassword}
                >
                  Ubah Password
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Profil;
