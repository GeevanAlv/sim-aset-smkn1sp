import React, { useState } from 'react';
import { Form, Input, Button, Card, Typography, message, Space } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuth } from '../../contexts/AuthContext';

const { Title, Text } = Typography;

const Login: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const { login } = useAuth();

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      await login(values.username, values.password);
      message.success('Login berhasil! Selamat datang.');
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Login gagal. Periksa username dan password.';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fafafa',
        backgroundImage: 'radial-gradient(#e4e4e7 1px, transparent 1px)',
        backgroundSize: '24px 24px',
        padding: 20,
      }}
    >
      <Card
        style={{
          width: 400,
          maxWidth: 'calc(100vw - 32px)',
          borderRadius: 14,
          boxShadow: '0 4px 24px rgba(0, 0, 0, 0.04)',
          border: '1px solid #e4e4e7',
          background: '#ffffff',
        }}
        styles={{ body: { padding: '36px 32px 28px' } }}
      >
        {/* Logo & Institutional Identity */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <img
            src="/logo-sekolah.png"
            alt="Logo SMKN 1 Simpang Pematang"
            style={{
              width: 64,
              height: 64,
              objectFit: 'contain',
              margin: '0 auto 14px auto',
              display: 'block',
            }}
          />
          <Title
            level={4}
            style={{
              margin: 0,
              color: '#09090b',
              fontWeight: 700,
              letterSpacing: '-0.025em',
            }}
          >
            SIM ASET
          </Title>
          <Text style={{ fontSize: 13, color: '#71717a', display: 'block', marginTop: 4 }}>
            Sistem Informasi Manajemen Aset Sekolah
          </Text>
          <Text style={{ fontSize: 12, color: '#18181b', fontWeight: 600 }}>
            SMK Negeri 1 Simpang Pematang
          </Text>
        </div>

        <Form
          form={form}
          name="login"
          onFinish={onFinish}
          size="large"
          layout="vertical"
          requiredMark={false}
        >
          <Form.Item
            label={<Text style={{ fontSize: 12.5, fontWeight: 500, color: '#3f3f46' }}>Username</Text>}
            name="username"
            rules={[{ required: true, message: 'Masukkan username' }]}
            style={{ marginBottom: 16 }}
          >
            <Input
              prefix={<UserOutlined style={{ color: '#a1a1aa' }} />}
              placeholder="Masukkan username"
              autoFocus
              style={{ borderRadius: 8, height: 42, fontSize: 14 }}
            />
          </Form.Item>

          <Form.Item
            label={<Text style={{ fontSize: 12.5, fontWeight: 500, color: '#3f3f46' }}>Password</Text>}
            name="password"
            rules={[{ required: true, message: 'Masukkan password' }]}
            style={{ marginBottom: 22 }}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#a1a1aa' }} />}
              placeholder="Masukkan password"
              style={{ borderRadius: 8, height: 42, fontSize: 14 }}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 14 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              style={{
                height: 42,
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              Masuk
            </Button>
          </Form.Item>
        </Form>

        {/* Subtle Toggle for Demo Accounts */}
        <div style={{ textAlign: 'center', marginTop: 8 }}>
          <Button
            type="link"
            size="small"
            onClick={() => setShowDemo((prev) => !prev)}
            style={{ fontSize: 12, color: '#71717a', padding: 0, height: 'auto' }}
          >
            {showDemo ? 'Sembunyikan Akun Demo' : 'Gunakan Akun Demo Pengujian'}
          </Button>
        </div>

        {showDemo && (
          <div
            style={{
              background: '#fafafa',
              padding: '12px',
              borderRadius: 10,
              border: '1px solid #e4e4e7',
              marginTop: 12,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                color: '#71717a',
                display: 'block',
                marginBottom: 8,
                textAlign: 'center',
                fontWeight: 500,
              }}
            >
              Klik role untuk mengisi otomatis
            </Text>
            <Space wrap size={[6, 6]} style={{ justifyContent: 'center', width: '100%' }}>
              {[
                { label: 'Admin', username: 'admin', password: 'admin123' },
                { label: 'Operator', username: 'operator', password: 'password123' },
                { label: 'Teknisi', username: 'teknisi', password: 'password123' },
                { label: 'Viewer', username: 'kepsek', password: 'password123' },
              ].map((role) => (
                <Button
                  key={role.label}
                  size="small"
                  onClick={() =>
                    form.setFieldsValue({ username: role.username, password: role.password })
                  }
                  style={{
                    fontSize: 11.5,
                    fontWeight: 500,
                    borderRadius: 6,
                    height: 28,
                  }}
                >
                  {role.label}
                </Button>
              ))}
            </Space>
          </div>
        )}

        {/* Footer */}
        <div
          style={{
            marginTop: 20,
            paddingTop: 14,
            borderTop: '1px solid #f4f4f5',
            textAlign: 'center',
          }}
        >
          <Text type="secondary" style={{ fontSize: 11.5 }}>
            &copy; 2026 SMKN 1 Simpang Pematang &middot; Kab. Mesuji
          </Text>
        </div>
      </Card>
    </div>
  );
};

export default Login;
