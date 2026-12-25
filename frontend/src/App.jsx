import { Component, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';

import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { SocketProvider } from './context/SocketContext';
import { NotificationProvider } from './context/NotificationContext';
import BrandedLoader from './components/BrandedLoader';
import ProtectedRoute, { CustomerStorefrontGuard, isStaffRole } from './routes/ProtectedRoute';

import CustomerLayout from './layouts/CustomerLayout';
import DashboardLayout from './layouts/DashboardLayout';

import HomePage from './pages/customer/HomePage';
import MenuPage from './pages/customer/MenuPage';
import CartCheckoutPage from './pages/customer/CartCheckoutPage';
import MyOrdersPage from './pages/customer/MyOrdersPage';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ProfilePage from './pages/auth/ProfilePage';

const CashierPOSPage = lazy(() => import('./pages/cashier/CashierPOSPage'));
const KitchenDashboardPage = lazy(() => import('./pages/kitchen/KitchenDashboardPage'));

const AdminOverviewPage = lazy(() => import('./pages/admin/AdminOverviewPage'));
const AdminMenuPage = lazy(() => import('./pages/admin/AdminMenuPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminInventoryPage = lazy(() => import('./pages/admin/AdminInventoryPage'));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage'));
const AdminStaffPage = lazy(() => import('./pages/admin/AdminStaffPage'));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));
const AdminDsaLabPage = lazy(() => import('./pages/admin/AdminDsaLabPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected UI error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#090D16] px-4 text-center text-white">
          <div className="max-w-md rounded-2xl border border-slate-800 bg-[#111827] p-8 shadow-2xl space-y-4">
            <h2 className="text-xl font-extrabold text-orange-400">Something went wrong</h2>
            <p className="text-xs text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-5 py-2.5 text-xs font-bold text-white"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function RoleAwareProfileShell() {
  const { user } = useAuth();
  return isStaffRole(user?.role) ? <DashboardLayout /> : <CustomerLayout />;
}

export default function App() {
  return (
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <SocketProvider>
            <NotificationProvider>
              <CartProvider>
                <BrowserRouter>
                  <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
                  <Suspense fallback={<BrandedLoader fullScreen />}>
                    <Routes>
                  {/* Customer & Public Portal (redirects Admin/Cashier/Kitchen directly to their workplace) */}
                  <Route
                    element={
                      <CustomerStorefrontGuard>
                        <CustomerLayout />
                      </CustomerStorefrontGuard>
                    }
                  >
                    <Route path="/" element={<HomePage />} />
                    <Route path="/menu" element={<MenuPage />} />
                    <Route path="/cart" element={<CartCheckoutPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route
                      path="/orders"
                      element={
                        <ProtectedRoute allowedRoles={['CUSTOMER']}>
                          <MyOrdersPage />
                        </ProtectedRoute>
                      }
                    />
                  </Route>

                  {/* Role-aware Profile Route (keeps Staff in DashboardLayout workplace) */}
                  <Route
                    element={
                      <ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN', 'CASHIER', 'KITCHEN_STAFF']}>
                        <RoleAwareProfileShell />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/profile" element={<ProfilePage />} />
                  </Route>

                  {/* Admin Dashboard */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<AdminOverviewPage />} />
                    <Route path="menu" element={<AdminMenuPage />} />
                    <Route path="orders" element={<AdminOrdersPage />} />
                    <Route path="inventory" element={<AdminInventoryPage />} />
                    <Route path="customers" element={<AdminCustomersPage />} />
                    <Route path="staff" element={<AdminStaffPage />} />
                    <Route path="reports" element={<AdminReportsPage />} />
                    <Route path="settings" element={<AdminSettingsPage />} />
                  </Route>

                  <Route
                    path="/algorithms"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<AdminDsaLabPage />} />
                  </Route>

                  {/* Cashier POS */}
                  <Route
                    path="/cashier"
                    element={
                      <ProtectedRoute allowedRoles={['CASHIER', 'ADMIN']}>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<CashierPOSPage />} />
                  </Route>

                  {/* Kitchen Display */}
                  <Route
                    path="/kitchen"
                    element={
                      <ProtectedRoute allowedRoles={['KITCHEN_STAFF', 'ADMIN']}>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<KitchenDashboardPage />} />
                    <Route path="customers" element={<AdminCustomersPage />} />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
              </BrowserRouter>
              </CartProvider>
            </NotificationProvider>
          </SocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
    </AppErrorBoundary>
  );
}
