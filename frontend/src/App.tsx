import React, { Suspense, lazy } from 'react';
import { ConfigProvider, Skeleton, Spin } from 'antd';
import idID from 'antd/locale/id_ID';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import MainLayout from './components/Layout/MainLayout';

const Login = lazy(() => import('./pages/Login/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const DataMaster = lazy(() => import('./pages/DataMaster/DataMaster'));
const GedungRuangan = lazy(() => import('./pages/GedungRuangan/GedungRuangan'));
const Pengadaan = lazy(() => import('./pages/Pengadaan/Pengadaan'));
const AsetTetap = lazy(() => import('./pages/AsetTetap/AsetTetap'));
const BHP = lazy(() => import('./pages/BHP/BHP'));
const Utilisasi = lazy(() => import('./pages/Utilisasi/Utilisasi'));
const Pemeliharaan = lazy(() => import('./pages/Pemeliharaan/Pemeliharaan'));
const ManajemenUser = lazy(() => import('./pages/ManajemenUser/ManajemenUser'));
const Profil = lazy(() => import('./pages/Profil/Profil'));
const LogAktivitas = lazy(() => import('./pages/LogAktivitas/LogAktivitas'));

const PageLoader: React.FC = () => (
  <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
    <Skeleton active paragraph={{ rows: 6 }} />
  </div>
);

// Protected Route component
const ProtectedRoute: React.FC<{ children: React.ReactNode; allowedRoles?: string[] }> = ({
  children,
  allowedRoles,
}) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" tip="Memuat..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

// Public route - redirect if already logged in
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" tip="Memuat..." />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
      {/* Public route - Login */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />

      {/* Protected routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        {/* Semua role bisa lihat Dashboard */}
        <Route index element={<Dashboard />} />

        {/* ADMIN & OPERATOR: Kelola data master, gedung, pengadaan, aset, bhp, utilisasi */}
        <Route
          path="data-master"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'OPERATOR']}>
              <DataMaster />
            </ProtectedRoute>
          }
        />
        <Route
          path="gedung-ruangan"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'OPERATOR']}>
              <GedungRuangan />
            </ProtectedRoute>
          }
        />
        <Route
          path="pengadaan"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'OPERATOR']}>
              <Pengadaan />
            </ProtectedRoute>
          }
        />
        <Route
          path="aset-tetap"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'OPERATOR', 'VIEWER']}>
              <AsetTetap />
            </ProtectedRoute>
          }
        />
        <Route
          path="bhp"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'OPERATOR']}>
              <BHP />
            </ProtectedRoute>
          }
        />
        <Route
          path="utilisasi"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'OPERATOR']}>
              <Utilisasi />
            </ProtectedRoute>
          }
        />

        {/* ADMIN, OPERATOR, TEKNISI, VIEWER: Pemeliharaan (Viewer hanya bisa lapor) */}
        <Route
          path="pemeliharaan"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'OPERATOR', 'TEKNISI', 'VIEWER']}>
              <Pemeliharaan />
            </ProtectedRoute>
          }
        />

        {/* ADMIN only: Manajemen User & Log Aktivitas */}
        <Route
          path="manajemen-user"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <ManajemenUser />
            </ProtectedRoute>
          }
        />
        <Route
          path="log-aktivitas"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <LogAktivitas />
            </ProtectedRoute>
          }
        />

        {/* Semua role: Profil & Ganti Password Saya */}
        <Route path="profil" element={<Profil />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
};

const App: React.FC = () => {
  return (
    <ConfigProvider
      locale={idID}
      theme={{
        token: {
          colorPrimary: '#0f172a',
          colorInfo: '#2563eb',
          colorSuccess: '#16a34a',
          colorWarning: '#d97706',
          colorError: '#dc2626',
          borderRadius: 8,
          borderRadiusLG: 12,
          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          colorBgContainer: '#ffffff',
          colorBgLayout: '#fafafa',
          colorText: '#09090b',
          colorTextSecondary: '#71717a',
          colorBorderSecondary: '#e4e4e7',
          boxShadowSecondary: '0 4px 16px rgba(0, 0, 0, 0.06)',
        },
        components: {
          Menu: {
            darkItemBg: 'transparent',
            darkSubMenuItemBg: 'transparent',
            darkItemSelectedBg: 'rgba(255, 255, 255, 0.1)',
            darkItemHoverBg: 'rgba(255, 255, 255, 0.05)',
            darkItemColor: '#a1a1aa',
            darkItemSelectedColor: '#ffffff',
            itemHeight: 38,
            itemMarginInline: 10,
            itemBorderRadius: 8,
          },
          Card: {
            headerBg: 'transparent',
            boxShadowTertiary: 'none',
          },
          Table: {
            headerBg: '#fafafa',
            headerColor: '#71717a',
            rowHoverBg: '#fafafa',
            borderColor: '#f4f4f5',
          },
          Button: {
            controlHeight: 36,
            borderRadius: 8,
            fontWeight: 500,
          },
          Input: {
            controlHeight: 38,
            borderRadius: 8,
          },
          Select: {
            controlHeight: 38,
            borderRadius: 8,
          },
        },
      }}
    >
      <Router>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </Router>
    </ConfigProvider>
  );
};

export default App;
