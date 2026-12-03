import React, { useState, useEffect } from 'react';
import { Layout, Menu, Avatar, Dropdown, Badge, Typography, Space, Tag, Drawer, Button } from 'antd';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  DashboardOutlined,
  DatabaseOutlined,
  BankOutlined,
  ShoppingCartOutlined,
  AppstoreOutlined,
  InboxOutlined,
  SwapOutlined,
  ToolOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  TeamOutlined,
  WarningOutlined,
  ExclamationCircleOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../api';
import SarprasAiCopilot from '../AI/SarprasAiCopilot';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const roleBadges: Record<string, { label: string; color: string }> = {
  ADMIN: { label: 'Administrator', color: 'red' },
  OPERATOR: { label: 'Operator Aset', color: 'blue' },
  TEKNISI: { label: 'Teknisi Perbaikan', color: 'orange' },
  VIEWER: { label: 'Viewer', color: 'green' },
};

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  const [alerts, setAlerts] = useState<{ bhpLowStock: number; asetPerbaikan: number; peminjamanAktif: number }>({
    bhpLowStock: 0,
    asetPerbaikan: 0,
    peminjamanAktif: 0,
  });
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Handle window resize for mobile breakpoint
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setMobileDrawerOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fetch real-time alerts for the bell icon
  React.useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const res = await api.get('/api/dashboard/stats');
        if (res.data?.stats) {
          setAlerts({
            bhpLowStock: res.data.stats.bhpLowStock || 0,
            asetPerbaikan: res.data.stats.asetPerbaikan || 0,
            peminjamanAktif: res.data.stats.peminjamanAktif || 0,
          });
        }
      } catch {
        // silent fail for header bell
      }
    };
    fetchAlerts();
  }, [location.pathname]);

  const totalAlertCount = (alerts.bhpLowStock > 0 ? 1 : 0) + (alerts.asetPerbaikan > 0 ? 1 : 0);

  const notificationItems = [
    {
      key: 'header-notif',
      disabled: true,
      label: (
        <div style={{ padding: '4px 0', borderBottom: '1px solid #f0f0f0', width: 260 }}>
          <Text strong style={{ color: '#1a3a6b' }}>Pemberitahuan Sistem</Text>
        </div>
      ),
    },
    alerts.bhpLowStock > 0
      ? {
          key: 'bhp-notif',
          icon: <WarningOutlined style={{ color: '#fa8c16' }} />,
          label: (
            <Link to="/bhp">
              <div>
                <Text strong style={{ fontSize: 12 }}>Stok BHP Menipis</Text>
                <div style={{ fontSize: 11, color: '#6b7280' }}>
                  {alerts.bhpLowStock} jenis barang perlu pengadaan ulang.
                </div>
              </div>
            </Link>
          ),
        }
      : null,
    alerts.asetPerbaikan > 0
      ? {
          key: 'perbaikan-notif',
          icon: <ToolOutlined style={{ color: '#ff4d4f' }} />,
          label: (
            <Link to="/pemeliharaan">
              <div>
                <Text strong style={{ fontSize: 12 }}>Aset dalam Perbaikan</Text>
                <div style={{ fontSize: 11, color: '#6b7280' }}>
                  {alerts.asetPerbaikan} tiket aktif butuh penanganan teknisi.
                </div>
              </div>
            </Link>
          ),
        }
      : null,
    alerts.peminjamanAktif > 0
      ? {
          key: 'pinjam-notif',
          icon: <SwapOutlined style={{ color: '#1677ff' }} />,
          label: (
            <Link to="/utilisasi">
              <div>
                <Text strong style={{ fontSize: 12 }}>Peminjaman Aktif</Text>
                <div style={{ fontSize: 11, color: '#6b7280' }}>
                  {alerts.peminjamanAktif} transaksi barang sedang dipinjam.
                </div>
              </div>
            </Link>
          ),
        }
      : null,
    totalAlertCount === 0 && alerts.peminjamanAktif === 0
      ? {
          key: 'empty-notif',
          disabled: true,
          label: (
            <div style={{ padding: '8px 0', textAlign: 'center', color: '#9ca3af', fontSize: 12 }}>
              Semua sistem sarpras dalam kondisi aman.
            </div>
          ),
        }
      : null,
  ].filter(Boolean) as any[];

  const handleMenuClick = ({ key }: { key: string }) => {
    if (key === 'profil') {
      navigate('/profil');
    } else if (key === 'logout') {
      logout();
      navigate('/login');
    }
  };

  const userMenuItems = [
    {
      key: 'user-info',
      disabled: true,
      label: (
        <div style={{ padding: '4px 0' }}>
          <Text strong style={{ display: 'block', color: '#1a3a6b' }}>
            {user?.nama || 'User'}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            @{user?.username || 'user'}
          </Text>
        </div>
      ),
    },
    { type: 'divider' as const },
    { key: 'profil', icon: <UserOutlined />, label: 'Profil & Ganti Password' },
    { key: 'logout', icon: <LogoutOutlined />, label: 'Keluar', danger: true },
  ];

  // Role-based menu filtering
  const allMenuItems = [
    {
      key: '/',
      icon: <DashboardOutlined />,
      label: <Link to="/">Dashboard</Link>,
      roles: ['ADMIN', 'OPERATOR', 'TEKNISI', 'VIEWER'],
    },
    {
      key: '/data-master',
      icon: <DatabaseOutlined />,
      label: <Link to="/data-master">Data Master</Link>,
      roles: ['ADMIN', 'OPERATOR'],
    },
    {
      key: '/gedung-ruangan',
      icon: <BankOutlined />,
      label: <Link to="/gedung-ruangan">Gedung & Ruangan</Link>,
      roles: ['ADMIN', 'OPERATOR'],
    },
    {
      key: '/pengadaan',
      icon: <ShoppingCartOutlined />,
      label: <Link to="/pengadaan">Pengadaan Barang</Link>,
      roles: ['ADMIN', 'OPERATOR'],
    },
    {
      key: '/aset-tetap',
      icon: <AppstoreOutlined />,
      label: <Link to="/aset-tetap">Aset Tetap (KIB)</Link>,
      roles: ['ADMIN', 'OPERATOR', 'VIEWER'],
    },
    {
      key: '/bhp',
      icon: <InboxOutlined />,
      label: <Link to="/bhp">Barang Habis Pakai</Link>,
      roles: ['ADMIN', 'OPERATOR'],
    },
    {
      key: '/utilisasi',
      icon: <SwapOutlined />,
      label: <Link to="/utilisasi">Utilisasi / Peminjaman</Link>,
      roles: ['ADMIN', 'OPERATOR'],
    },
    {
      key: '/pemeliharaan',
      icon: <ToolOutlined />,
      label: <Link to="/pemeliharaan">Pemeliharaan</Link>,
      roles: ['ADMIN', 'OPERATOR', 'TEKNISI', 'VIEWER'],
    },
    {
      key: '/manajemen-user',
      icon: <TeamOutlined />,
      label: <Link to="/manajemen-user">Manajemen User</Link>,
      roles: ['ADMIN'],
    },
    {
      key: '/log-aktivitas',
      icon: <HistoryOutlined />,
      label: <Link to="/log-aktivitas">Log Aktivitas</Link>,
      roles: ['ADMIN'],
    },
  ];

  const currentRole = user?.role || 'VIEWER';
  const menuItems = allMenuItems
    .filter((item) => item.roles.includes(currentRole))
    .map((item) => ({
      key: item.key,
      icon: item.icon,
      label: item.label,
    }));

  const pageTitles: Record<string, string> = {
    '/': 'Dashboard',
    '/data-master': 'Data Master',
    '/gedung-ruangan': 'Gedung & Ruangan',
    '/pengadaan': 'Pengadaan Barang',
    '/aset-tetap': 'Manajemen Aset Tetap (KIB)',
    '/bhp': 'Barang Habis Pakai (BHP)',
    '/utilisasi': 'Utilisasi & Peminjaman',
    '/pemeliharaan': 'Pemeliharaan & Perbaikan',
    '/manajemen-user': 'Manajemen Pengguna & Hak Akses',
    '/log-aktivitas': 'Log Aktivitas Pengguna',
    '/profil': 'Profil & Keamanan Akun',
  };

  const currentRoleInfo = roleBadges[currentRole] || { label: currentRole, color: 'blue' };

  return (
    <Layout style={{ minHeight: '100vh', overflowX: 'hidden' }}>
      {/* ── MOBILE DRAWER NAVIGATION ── */}
      <Drawer
        placement="left"
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        width={270}
        bodyStyle={{
          padding: 0,
          background: '#0f172a',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
        headerStyle={{ display: 'none' }}
      >
        <div>
          {/* Logo Area in Drawer */}
          <div
            style={{
              padding: '20px 18px',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <img
              src="/logo-sekolah.png"
              alt="Logo SMKN 1 Simpang Pematang"
              style={{
                width: 36,
                height: 36,
                objectFit: 'contain',
                flexShrink: 0,
              }}
            />
            <div>
              <div style={{ color: '#f8fafc', fontWeight: 700, fontSize: 14, letterSpacing: '0.01em', lineHeight: 1.25 }}>
                SIM ASET
              </div>
              <div style={{ color: '#94a3b8', fontSize: 11, fontWeight: 500, lineHeight: 1.3 }}>
                SMKN 1 Simpang Pematang
              </div>
            </div>
          </div>

          {/* Menu */}
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems}
            onClick={() => setMobileDrawerOpen(false)}
            style={{
              background: 'transparent',
              border: 'none',
              marginTop: 8,
            }}
          />
        </div>

        {/* User Card & Logout in Drawer Footer */}
        <div style={{ padding: '16px', borderTop: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.25)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Avatar size={34} icon={<UserOutlined />} style={{ background: '#2563eb' }} />
            <div style={{ overflow: 'hidden' }}>
              <div style={{ color: '#ffffff', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {user?.nama || 'Pengguna'}
              </div>
              <Tag color={currentRoleInfo.color} style={{ fontSize: 10, margin: 0, padding: '0 4px', lineHeight: '16px' }}>
                {currentRoleInfo.label}
              </Tag>
            </div>
          </div>
          <Space style={{ width: '100%' }} direction="vertical" size={8}>
            <Button
              block
              icon={<UserOutlined />}
              size="small"
              onClick={() => {
                setMobileDrawerOpen(false);
                navigate('/profil');
              }}
              style={{ borderRadius: 8, background: 'rgba(255,255,255,0.12)', color: '#fff', border: 'none' }}
            >
              Profil &amp; Password
            </Button>
            <Button
              danger
              block
              icon={<LogoutOutlined />}
              size="small"
              onClick={() => {
                setMobileDrawerOpen(false);
                logout();
                navigate('/login');
              }}
              style={{ borderRadius: 8 }}
            >
              Keluar Sistem
            </Button>
          </Space>
        </div>
      </Drawer>

      {/* ── DESKTOP SIDEBAR (Hanya di layar Desktop / Tablet Luas) ── */}
      {!isMobile && (
        <Sider
          trigger={null}
          collapsible
          collapsed={collapsed}
          width={240}
          style={{
            background: '#0f172a',
            borderRight: '1px solid rgba(255,255,255,0.06)',
            position: 'fixed',
            height: '100vh',
            left: 0,
            top: 0,
            zIndex: 100,
            overflowY: 'auto',
            overflowX: 'hidden',
          }}
        >
          {/* LOGO AREA */}
          <div
            style={{
              padding: collapsed ? '18px 8px' : '20px 18px',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              gap: 12,
              minHeight: 74,
            }}
          >
            <img
              src="/logo-sekolah.png"
              alt="Logo SMKN 1 Simpang Pematang"
              style={{
                width: 36,
                height: 36,
                objectFit: 'contain',
                flexShrink: 0,
              }}
            />
            {!collapsed && (
              <div style={{ overflow: 'hidden' }}>
                <div style={{ color: '#f8fafc', fontWeight: 700, fontSize: 14, letterSpacing: '0.01em', lineHeight: 1.25 }}>
                  SIM ASET
                </div>
                <div style={{ color: '#94a3b8', fontSize: 11, fontWeight: 500, lineHeight: 1.3 }}>
                  SMKN 1 Simpang Pematang
                </div>
              </div>
            )}
          </div>

          {/* MENU */}
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems}
            style={{
              background: 'transparent',
              border: 'none',
              marginTop: 8,
            }}
          />

          {/* BOTTOM INFO */}
          {!collapsed && (
            <div
              style={{
                position: 'absolute',
                bottom: 16,
                left: 0,
                right: 0,
                textAlign: 'center',
                color: 'rgba(255,255,255,0.3)',
                fontSize: 11,
                padding: '0 16px',
              }}
            >
              v1.0.0 &copy; 2026 SMKN 1 Simpang Pematang
            </div>
          )}
        </Sider>
      )}

      {/* ── MAIN CONTENT AREA (Adaptif: marginLeft 0 di HP) ── */}
      <Layout
        style={{
          marginLeft: isMobile ? 0 : (collapsed ? 80 : 240),
          transition: 'margin-left 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          minHeight: '100vh',
          background: '#fafafa',
          width: isMobile ? '100%' : undefined,
          maxWidth: '100vw',
          overflowX: 'hidden',
        }}
      >
        {/* HEADER */}
        <Header
          style={{
            position: isMobile ? 'fixed' : 'sticky',
            top: 0,
            left: isMobile ? 0 : undefined,
            right: isMobile ? 0 : undefined,
            width: isMobile ? '100%' : undefined,
            zIndex: 99,
            padding: isMobile ? '0 16px' : '0 28px',
            background: 'rgba(255, 255, 255, 0.94)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            borderBottom: '1px solid #e4e4e7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: isMobile ? 64 : 64,
          }}
        >
          {/* LEFT: Toggle + Breadcrumb */}
          <Space size={isMobile ? 10 : 16}>
            <div
              onClick={() => {
                if (isMobile) {
                  setMobileDrawerOpen(true);
                } else {
                  setCollapsed(!collapsed);
                }
              }}
              style={{
                fontSize: isMobile ? 20 : 18,
                cursor: 'pointer',
                color: '#0f172a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: isMobile ? 42 : 38,
                height: isMobile ? 42 : 38,
                borderRadius: 10,
                background: '#f4f4f5',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#e2e8f0')}
              onMouseLeave={(e) => (e.currentTarget.style.background = '#f1f5f9')}
            >
              {isMobile ? <MenuUnfoldOutlined /> : (collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />)}
            </div>
            <div>
              {!isMobile && (
                <>
                  <Text style={{ color: '#94a3b8', fontSize: 13 }}>Beranda</Text>
                  <Text style={{ color: '#cbd5e1', fontSize: 13, margin: '0 6px' }}>/</Text>
                </>
              )}
              <Text style={{ color: '#1e293b', fontSize: isMobile ? 14 : 14, fontWeight: 700 }}>
                {pageTitles[location.pathname] || 'SIM ASET'}
              </Text>
            </div>
          </Space>

          {/* RIGHT: Actions */}
          <Space size={isMobile ? 10 : 16}>
            <Dropdown menu={{ items: notificationItems }} placement="bottomRight" trigger={['click']}>
              <Badge count={totalAlertCount} size="small" overflowCount={99}>
                <div
                  style={{
                    width: isMobile ? 40 : 38,
                    height: isMobile ? 40 : 38,
                    borderRadius: 10,
                    background: totalAlertCount > 0 ? '#fef2f2' : '#f8fafc',
                    border: '1px solid #e4e4e7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: totalAlertCount > 0 ? '#ef4444' : '#475569',
                    transition: 'all 0.2s',
                  }}
                >
                  <BellOutlined style={{ fontSize: isMobile ? 17 : 16 }} />
                </div>
              </Badge>
            </Dropdown>

            <Dropdown
              menu={{ items: userMenuItems, onClick: handleMenuClick }}
              placement="bottomRight"
            >
              <Space style={{ cursor: 'pointer', padding: '2px', borderRadius: 8 }}>
                <Avatar
                  style={{
                    background: '#0f172a',
                    cursor: 'pointer',
                  }}
                  icon={<UserOutlined />}
                  size={isMobile ? 38 : 36}
                />
                {!isMobile && (
                  <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.3 }}>
                    <Text style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>
                      {user?.nama || 'Administrator'}
                    </Text>
                    <Tag
                      color={currentRoleInfo.color}
                      style={{ fontSize: 10, lineHeight: '16px', padding: '0 6px', margin: 0, width: 'fit-content' }}
                    >
                      {currentRoleInfo.label}
                    </Tag>
                  </div>
                )}
              </Space>
            </Dropdown>
          </Space>
        </Header>

        {/* CONTENT */}
        <Content
          style={{
            padding: isMobile ? '78px 14px 78px' : '24px 28px',
            minHeight: 'calc(100vh - 64px)',
            background: '#fafafa',
            maxWidth: 1400,
            width: '100%',
            margin: '0 auto',
            boxSizing: 'border-box',
          }}
        >
          <Outlet />
        </Content>

        {/* ── MOBILE BOTTOM NAVIGATION (Jangkauan Ibu Jari, Tanpa Scroll ke Atas) ── */}
        {isMobile && (
          <nav
            aria-label="Navigasi cepat mobile"
            style={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              height: 58,
              background: 'rgba(255, 255, 255, 0.96)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              borderTop: '1px solid #e4e4e7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-around',
              zIndex: 98,
              paddingBottom: 'env(safe-area-inset-bottom)',
            }}
          >
            {[
              { path: '/', label: 'Beranda', icon: <DashboardOutlined />, roles: ['ADMIN', 'OPERATOR', 'TEKNISI', 'VIEWER'] },
              { path: '/aset-tetap', label: 'Aset', icon: <AppstoreOutlined />, roles: ['ADMIN', 'OPERATOR', 'VIEWER'] },
              { path: '/bhp', label: 'BHP', icon: <InboxOutlined />, roles: ['ADMIN', 'OPERATOR'] },
              { path: '/pemeliharaan', label: 'Lapor', icon: <ToolOutlined />, roles: ['ADMIN', 'OPERATOR', 'TEKNISI', 'VIEWER'] },
            ]
              .filter((tab) => tab.roles.includes(currentRole))
              .map((tab) => {
                const active = location.pathname === tab.path;
                return (
                  <button
                    key={tab.path}
                    type="button"
                    onClick={() => navigate(tab.path)}
                    style={{
                      background: 'none',
                      border: 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                      padding: '6px 10px',
                      cursor: 'pointer',
                      color: active ? '#0f172a' : '#71717a',
                      fontWeight: active ? 700 : 500,
                      fontSize: 11,
                    }}
                  >
                    <span style={{ fontSize: 18, lineHeight: 1 }}>{tab.icon}</span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              style={{
                background: 'none',
                border: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                padding: '6px 10px',
                cursor: 'pointer',
                color: mobileDrawerOpen ? '#0f172a' : '#71717a',
                fontWeight: 500,
                fontSize: 11,
              }}
            >
              <span style={{ fontSize: 18, lineHeight: 1 }}>
                <MenuUnfoldOutlined />
              </span>
              <span>Menu</span>
            </button>
          </nav>
        )}

        {/* ── Sarpras AI Copilot (Global Floating Assistant) ── */}
        <SarprasAiCopilot />
      </Layout>
    </Layout>
  );
};

export default MainLayout;
